import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, errorResponse, forbiddenResponse, unauthorizedResponse } from '../../utils/helpers'
import { resolveOwnerImage } from '../../utils/owner-images'
import { getOwnerManagementEntitlements } from '../../utils/owner-subscription'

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

  const entitlements = await getOwnerManagementEntitlements(supabase, user.id)
  const allUnitIds = (data || []).flatMap((building: any) =>
    (Array.isArray(building.units) ? building.units : []).map((unit: any) => unit.id),
  )
  let managedIds = new Set<string>()
  if (allUnitIds.length) {
    const { data: managedUnits } = await supabase
      .from('managed_units')
      .select('unit_id')
      .eq('host_id', user.id)
      .in('unit_id', allUnitIds)
    managedIds = new Set((managedUnits || []).map((row) => row.unit_id))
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
      image: resolveOwnerImage(
        building.main_image || building.images?.[0],
        building.category,
        building.id,
      ),
      active: building.is_active,
      featured: Boolean(building.boost_expires_at && new Date(building.boost_expires_at) > new Date()),
      rating: Number(building.avg_rating || 0),
      reviewCount: Number(building.review_count || 0),
      unitsCount: units.length,
      managedUnitsCount: units.filter((unit) => managedIds.has(unit.id)).length,
      occupiedUnits,
      availableUnits,
      monthlyPrice: displayUnit.price_monthly ? Number(displayUnit.price_monthly) : null,
      dailyPrice: displayUnit.price_daily ? Number(displayUnit.price_daily) : null,
      createdAt: building.created_at,
    }
  })

  return successResponse({ properties, subscription: entitlements })
})
