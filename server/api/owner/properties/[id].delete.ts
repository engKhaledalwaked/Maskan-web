import { getSupabaseClient } from '../../../utils/supabase'
import {
  errorResponse,
  forbiddenResponse,
  notFoundResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../../utils/helpers'

export default defineEventHandler(async (event) => {
  const propertyId = getRouterParam(event, 'id')

  if (!propertyId) {
    return validationErrorResponse({ id: ['معرف العقار مطلوب'] })
  }

  const supabase = getSupabaseClient(event)
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorizedResponse()
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profileError || profile?.role !== 'host') {
    return forbiddenResponse()
  }

  const { data: property, error: propertyError } = await supabase
    .from('buildings')
    .select('id')
    .eq('id', propertyId)
    .eq('host_id', user.id)
    .maybeSingle()

  if (propertyError) {
    return errorResponse('FETCH_PROPERTY_FAILED', 'تعذر التحقق من العقار')
  }

  if (!property) {
    return notFoundResponse('العقار')
  }

  // Booking history is intentionally preserved. The database also enforces this
  // through foreign keys, but checking first lets the owner receive a clear message.
  const { count: bookingsCount, error: bookingsError } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('building_id', propertyId)

  if (bookingsError) {
    return errorResponse('CHECK_BOOKINGS_FAILED', 'تعذر التحقق من حجوزات العقار')
  }

  if ((bookingsCount || 0) > 0) {
    return errorResponse(
      'PROPERTY_HAS_BOOKINGS',
      'لا يمكن حذف عقار مرتبط بحجوزات حفاظاً على سجل الحجوزات.'
    )
  }

  const { error: deleteError } = await supabase
    .from('buildings')
    .delete()
    .eq('id', propertyId)
    .eq('host_id', user.id)

  if (deleteError) {
    return errorResponse('DELETE_PROPERTY_FAILED', 'تعذر حذف العقار، حاول مرة أخرى')
  }

  return successResponse({ id: propertyId }, 'تم حذف العقار بنجاح')
})
