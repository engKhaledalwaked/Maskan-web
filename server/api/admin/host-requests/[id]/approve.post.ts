import { getSupabaseClient, getSupabaseServiceClient } from '../../../../utils/supabase'
import { getCurrentUser } from '../../../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
} from '../../../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  if (profile?.role !== 'admin') return forbiddenResponse()

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('الطلب')

  let admin
  try {
    admin = getSupabaseServiceClient()
  } catch (err: any) {
    return errorResponse('SERVICE_ROLE_REQUIRED', err.statusMessage || 'إعدادات الخدمة غير متوفرة')
  }

  const { data: request, error: lookupErr } = await admin
    .from('host_requests')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (lookupErr) return errorResponse('LOOKUP_FAILED', lookupErr.message)
  if (!request) return notFoundResponse('الطلب')
  if (request.status !== 'pending') {
    return errorResponse('INVALID_STATE', `الطلب في الحالة ${request.status}`)
  }

  // Create the auth user (or find existing) and promote to host.
  // The migration trigger `ensure_free_subscription` will create a free subscription.
  let userId: string | null = null

  // Look for existing profile by phone first
  const { data: existing } = await admin
    .from('profiles')
    .select('id')
    .eq('phone', request.phone)
    .maybeSingle()

  if (existing) {
    userId = existing.id
  } else {
    // Create the auth user. Password was hashed during host-request submission.
    // We can't recover the original password, so we'll set a temp one and
    // require the user to reset via OTP. For now, we accept the password_hash
    // limitation by inviting via email OR using a generated password the
    // admin shares manually.
    const tempPassword = `Maskan-${Math.random().toString(36).slice(2, 12)}!`
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      phone: request.phone,
      email: request.email || undefined,
      phone_confirm: true,
      email_confirm: !!request.email,
      password: tempPassword,
      user_metadata: {
        first_name: request.first_name,
        last_name: request.last_name,
        role: 'host',
        phone: request.phone,
        email: request.email || null,
      },
    })
    if (createErr || !created.user) {
      return errorResponse('USER_CREATE_FAILED', createErr?.message || 'تعذّر إنشاء حساب المستخدم')
    }
    userId = created.user.id
  }

  // Promote profile to host (the existing trigger ensures the row exists)
  await admin.from('profiles').update({ role: 'host' }).eq('id', userId)

  // Mark request approved (this fires the notification trigger from migration 004)
  const { error: updateErr } = await admin
    .from('host_requests')
    .update({
      status: 'approved',
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (updateErr) return errorResponse('UPDATE_FAILED', updateErr.message)

  return successResponse({ id, userId }, 'تمت الموافقة على الطلب')
})
