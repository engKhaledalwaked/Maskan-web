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

  const { error: updateErr } = await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', id)

  if (updateErr) return errorResponse('UPDATE_FAILED', updateErr.message)

  // If the unit was occupied/locked, free it up
  await supabase.rpc('release_unit_lock', { p_unit_id: booking.unit_id })
  await supabase
    .from('units')
    .update({ status: 'available' })
    .eq('id', booking.unit_id)
    .eq('status', 'occupied')

  return successResponse({ id }, 'تم إلغاء الحجز')
})
