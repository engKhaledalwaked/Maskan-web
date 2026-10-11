import { getSupabaseClient } from '../../../utils/supabase'
import { getCurrentUser } from '../../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
} from '../../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('الحجز')

  const { data: booking, error } = await supabase
    .from('bookings')
    .select('id, status, building_id, unit_id, building:buildings (host_id)')
    .eq('id', id)
    .maybeSingle()

  if (error) return errorResponse('LOOKUP_FAILED', error.message)
  if (!booking) return notFoundResponse('الحجز')

  const hostId = (booking.building as any)?.host_id
  if (hostId !== user.id) return forbiddenResponse()

  if (booking.status !== 'pending') {
    return errorResponse('INVALID_STATE', `الحجز في حالة ${booking.status}`)
  }

  // The database function locks the booking and unit, then verifies the host
  // id again immediately before changing any state.
  const { error: decisionErr } = await supabase.rpc('decide_booking', {
    p_booking_id: id,
    p_decision: 'confirm',
  })

  if (decisionErr) {
    console.error('[booking-confirm] secure RPC failed', {
      code: decisionErr.code,
      message: decisionErr.message,
    })
    const safeMessage =
      decisionErr.message === 'انتهت مدة طلب الحجز ولا يمكن تأكيده'
        ? decisionErr.message
        : 'تعذر تأكيد الحجز. قد تكون حالة الوحدة أو الحجز تغيّرت.'
    return errorResponse('CONFIRM_FAILED', safeMessage)
  }

  return successResponse({ id }, 'تم تأكيد الحجز')
})
