import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, errorResponse, forbiddenResponse, unauthorizedResponse } from '../../utils/helpers'
import { resolveOwnerImage } from '../../utils/owner-images'
import { getEffectiveManagedUnitIds, getOwnerManagementEntitlements } from '../../utils/owner-subscription'
import { getEffectiveBoostLevel } from '../../../shared/boostPricing'
import { getListingQuota, listingStatus } from '../../utils/listings'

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
    .select(
      `
      id,
      name_ar,
      category,
      address_text,
      city,
      main_image,
      images,
      is_active,
      published_at,
      listing_expires_at,
      is_featured,
      boost_level,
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
    `,
    )
    .eq('host_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return errorResponse('FETCH_ERROR', 'تعذر جلب عقارات المالك')
  }

  const [entitlements, listingQuota] = await Promise.all([
    getOwnerManagementEntitlements(supabase, user.id),
    getListingQuota(supabase),
  ])
  const { unitIds: managedIds } = await getEffectiveManagedUnitIds(supabase, user.id, entitlements.unitSelectionLimit)

  const properties = (data || []).map((building: any) => {
    const units: Array<{ id: string; status: string; price_monthly?: number | null; price_daily?: number | null }> =
      Array.isArray(building.units) ? building.units : []
    const occupiedUnits = units.filter((unit) => unit.status === 'occupied').length
    const availableUnits = units.filter((unit) => unit.status === 'available').length
    const displayUnit = units.find((unit) => unit.status === 'available') ?? units[0]
    const boostLevel = getEffectiveBoostLevel(building.boost_level, building.boost_expires_at)

    return {
      id: building.id,
      name: building.name_ar,
      category: building.category,
      city: building.city,
      address: building.address_text,
      image: resolveOwnerImage(building.main_image || building.images?.[0], building.category, building.id),
      active: building.is_active,
      listing: {
        status: listingStatus(building),
        publishedAt: building.published_at || null,
        expiresAt: building.listing_expires_at || null,
      },
      featured: Boolean(boostLevel),
      boostLevel,
      boostExpiresAt: boostLevel ? building.boost_expires_at : null,
      rating: Number(building.avg_rating || 0),
      reviewCount: Number(building.review_count || 0),
      unitsCount: units.length,
      managedUnitsCount: units.filter((unit) => managedIds.has(unit.id)).length,
      occupiedUnits,
      availableUnits,
      monthlyPrice: displayUnit?.price_monthly ? Number(displayUnit.price_monthly) : null,
      dailyPrice: displayUnit?.price_daily ? Number(displayUnit.price_daily) : null,
      createdAt: building.created_at,
    }
  })

  return successResponse({ properties, subscription: entitlements, listingQuota })
})
