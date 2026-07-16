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
    .select('id, status, tenant_id, unit_id, building:buildings (host_id)')
    .eq('id', id)
    .maybeSingle()

  if (error) return errorResponse('LOOKUP_FAILED', error.message)
  if (!booking) return notFoundResponse('الحجز')

  const hostId = (booking.building as any)?.host_id
  const allowed = booking.tenant_id === user.id || hostId === user.id
  if (!allowed) return forbiddenResponse()

  if (!['pending', 'confirmed'].includes(booking.status)) {
    return errorResponse('INVALID_STATE', `لا يمكن إلغاء الحجز في حالته الحالية (${booking.status})`)
  }

  // The database function locks the booking and verifies the tenant/host id
  // before cancelling and releasing only the unit state tied to this booking.
  const { error: cancelErr } = await supabase.rpc('cancel_booking', {
    p_booking_id: id,
  })

  if (cancelErr) {
    console.error('[booking-cancel] secure RPC failed', {
      code: cancelErr.code,
      message: cancelErr.message,
    })
    return errorResponse('CANCEL_FAILED', 'تعذر إلغاء الحجز. قد تكون حالته تغيّرت.')
  }

  return successResponse({ id }, 'تم إلغاء الحجز')
})
