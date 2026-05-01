import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, errorResponse, forbiddenResponse, unauthorizedResponse } from '../../utils/helpers'

export default defineEventHandler(async (event) => {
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

  const { data, error } = await supabase
    .from('buildings')
    .select(`
      id,
      name_ar,
      category,
      address_text,
      city,
      main_image,
      images,
      is_active,
      is_featured,
      boost_expires_at,
      avg_rating,
      review_count,
      created_at,
      units (
        id,
        status,
        price_daily,
        price_weekly,
        price_monthly,
        price_yearly,
        bedrooms,
        bathrooms,
        area_sqm
      )
    `)
    .eq('host_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return errorResponse('FETCH_ERROR', 'تعذر جلب عقارات المالك')
  }

  const properties = (data || []).map((building: any) => {
    const units = Array.isArray(building.units) ? building.units : []
    const occupiedUnits = units.filter((unit) => unit.status === 'occupied').length
    const availableUnits = units.filter((unit) => unit.status === 'available').length
    const displayUnit = units.find((unit) => unit.status === 'available') || units[0] || {}

    return {
      id: building.id,
      name: building.name_ar,
      category: building.category,
      city: building.city,
      address: building.address_text,
      image: building.main_image || building.images?.[0] || defaultImageFor(building.category),
      active: building.is_active,
      featured: Boolean(building.boost_expires_at && new Date(building.boost_expires_at) > new Date()),
      rating: Number(building.avg_rating || 0),
      reviewCount: Number(building.review_count || 0),
      unitsCount: units.length,
      occupiedUnits,
      availableUnits,
      monthlyPrice: displayUnit.price_monthly ? Number(displayUnit.price_monthly) : null,
      dailyPrice: displayUnit.price_daily ? Number(displayUnit.price_daily) : null,
      createdAt: building.created_at,
    }
  })

  return successResponse({ properties })
})

function defaultImageFor(category: string) {
  if (category === 'tourist') return '/images/sections/tourist-apartments-rooms.webp'
  if (category === 'student') return '/images/sections/student-housing.webp'
  return '/images/sections/residential-apartments.webp'
}
