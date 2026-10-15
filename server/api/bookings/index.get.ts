import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { resolveOwnerImage } from '../../utils/owner-images'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const query = getQuery(event)
  const scope = query.scope === 'host' ? 'host' : 'tenant'

  let select = `
    id,
    booking_code,
    rental_type,
    start_date,
    end_date,
    total_price,
    status,
    created_at,
    unit:units (id, unit_number),
    building:buildings (id, name_ar, name_en, main_image, category, city, address_text, contact_phone, host_id),
    review:reviews (id)
  `

  let request = supabase.from('bookings').select(select).order('created_at', { ascending: false })

  if (scope === 'tenant') {
    request = request.eq('tenant_id', user.id)
  } else {
    // Host scope: list bookings on buildings owned by this user
    const { data: ownedBuildings, error: ownErr } = await supabase.from('buildings').select('id').eq('host_id', user.id)

    if (ownErr) return errorResponse('BUILDINGS_LOOKUP_FAILED', ownErr.message)

    const ids = (ownedBuildings || []).map((b) => b.id)
    if (!ids.length) {
      return successResponse({ bookings: [] })
    }
    request = request.in('building_id', ids)
  }

  const { data, error } = await request
  if (error) return errorResponse('BOOKINGS_FETCH_FAILED', error.message)

  const bookings = (data || []).map(({ review, ...booking }: any) => {
    const reviewed = Array.isArray(review) ? review.length > 0 : Boolean(review)
    const building = Array.isArray(booking.building) ? booking.building[0] : booking.building
    if (!building) return { ...booking, reviewed }

    return {
      ...booking,
      reviewed,
      building: {
        ...building,
        main_image: resolveOwnerImage(building.main_image, building.category, building.id),
      },
    }
  })

  return successResponse({ bookings })
})
