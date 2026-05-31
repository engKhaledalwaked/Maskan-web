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

  const { error: updateErr } = await supabase
    .from('bookings')
    .update({ status: 'confirmed' })
    .eq('id', id)

  if (updateErr) return errorResponse('UPDATE_FAILED', updateErr.message)

  // Mark unit occupied + release lock
  await supabase
    .from('units')
    .update({ status: 'occupied', is_locked: false, locked_at: null, locked_by: null })
    .eq('id', booking.unit_id)

  return successResponse({ id }, 'تم تأكيد الحجز')
})
