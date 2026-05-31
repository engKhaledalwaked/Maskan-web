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
  if (!id) return notFoundResponse('المستخدم')

  let admin
  try { admin = getSupabaseServiceClient() } catch (err: any) {
    return errorResponse('SERVICE_ROLE_REQUIRED', err.statusMessage || 'إعدادات الخدمة غير متوفرة')
  }

  const { data: target, error: lookupErr } = await admin
    .from('profiles')
    .select('is_active')
    .eq('id', id)
    .maybeSingle()
  if (lookupErr) return errorResponse('LOOKUP_FAILED', lookupErr.message)
  if (!target) return notFoundResponse('المستخدم')

  const { error } = await admin
    .from('profiles')
    .update({ is_active: !target.is_active })
    .eq('id', id)
  if (error) return errorResponse('UPDATE_FAILED', error.message)

  return successResponse({ id, is_active: !target.is_active })
})
