import { getSupabaseServiceClient } from '../../utils/supabase'
import { successResponse, errorResponse } from '../../utils/helpers'

/**
 * Scheduled trigger that completes confirmed bookings past their end_date and
 * releases their units. Backs up the in-database pg_cron schedule so the
 * lifecycle still advances on projects where pg_cron is not enabled.
 *
 * Invoked hourly/daily by Vercel Cron (see vercel.json). Vercel attaches
 * `Authorization: Bearer ${CRON_SECRET}` automatically when CRON_SECRET is set,
 * which we verify so the endpoint cannot be triggered by the public.
 */
export default defineEventHandler(async (event) => {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    setResponseStatus(event, 503)
    return errorResponse('CRON_NOT_CONFIGURED', 'CRON_SECRET غير مهيأ')
  }

  if (getHeader(event, 'authorization') !== `Bearer ${secret}`) {
    setResponseStatus(event, 401)
    return errorResponse('UNAUTHORIZED', 'غير مصرح بالوصول')
  }

  let admin
  try {
    admin = getSupabaseServiceClient()
  } catch (err: any) {
    setResponseStatus(event, 503)
    return errorResponse('SERVICE_ROLE_REQUIRED', err.statusMessage || 'إعدادات الخدمة غير متوفرة')
  }

  const { data, error } = await admin.rpc('complete_expired_bookings')
  if (error) {
    setResponseStatus(event, 500)
    return errorResponse('CRON_FAILED', error.message)
  }

  return successResponse({ completed: data ?? 0 })
})
