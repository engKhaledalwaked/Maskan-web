import { getSupabaseClient, getSupabaseServiceClient } from '../../../../utils/supabase'
import { getCurrentUser } from '../../../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
} from '../../../../utils/helpers'

interface Body { reason?: string }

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

  const body = (await readBody(event)) as Body

  let admin
  try {
    admin = getSupabaseServiceClient()
  } catch (err: any) {
    return errorResponse('SERVICE_ROLE_REQUIRED', err.statusMessage || 'إعدادات الخدمة غير متوفرة')
  }

  const { error } = await admin
    .from('host_requests')
    .update({
      status: 'rejected',
      rejection_reason: body.reason || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) return errorResponse('UPDATE_FAILED', error.message)

  return successResponse({ id }, 'تم رفض الطلب')
})
