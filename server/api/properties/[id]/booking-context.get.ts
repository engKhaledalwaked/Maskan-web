import { getSupabaseClient } from '../../../utils/supabase'
import { onlyPublicListings } from '../../../utils/listings'
import { errorResponse, notFoundResponse, successResponse } from '../../../utils/helpers'

type RentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'

const RENTAL_TYPES: RentalType[] = ['daily', 'weekly', 'monthly', 'yearly']

export default defineEventHandler(async (event) => {
  const propertyId = getRouterParam(event, 'id')
  if (!propertyId) return notFoundResponse('العقار')

  const supabase = getSupabaseClient(event)
  const { data: building, error: buildingError } = await onlyPublicListings(
    supabase.from('buildings').select('id, host_id, is_active').eq('id', propertyId),
  ).maybeSingle()

  if (buildingError) {
    return errorResponse('PROPERTY_CONTEXT_FAILED', 'تعذر جلب خيارات هذا العقار')
  }
  if (!building) return notFoundResponse('العقار')

  const [unitsResult, hostResult] = await Promise.all([
    supabase
      .from('units')
      .select(
        `
        id,
        unit_number,
        price_daily,
        price_weekly,
        price_monthly,
        price_yearly,
        rental_types,
        bedrooms,
        bathrooms,
        area_sqm,
        amenities,
        status,
        is_locked
      `,
      )
      .eq('building_id', building.id)
      .order('unit_number', { ascending: true }),
    supabase
      .from('profiles')
      .select('id, first_name, last_name, is_verified, created_at')
      .eq('id', building.host_id)
      .maybeSingle(),
  ])

  if (unitsResult.error) {
    return errorResponse('UNITS_FETCH_FAILED', 'تعذر جلب الوحدات المتاحة')
  }

  const units = (unitsResult.data || [])
    .map((unit: any) => mapUnit(unit))
    .sort((left, right) => {
      const availabilityDifference = Number(!left.available) - Number(!right.available)
      if (availabilityDifference) return availabilityDifference
      return String(left.unitNumber || left.id).localeCompare(String(right.unitNumber || right.id), undefined, {
        numeric: true,
        sensitivity: 'base',
      })
    })

  const host =
    hostResult.error || !hostResult.data
      ? null
      : {
          name: [hostResult.data.first_name, hostResult.data.last_name].filter(Boolean).join(' '),
          verified: Boolean(hostResult.data.is_verified),
          memberSince: hostResult.data.created_at || null,
        }

  return successResponse({
    units,
    availableUnits: units.filter((unit) => unit.available).length,
    host,
  })
})

function mapUnit(unit: any) {
  const prices = {
    daily: positivePrice(unit.price_daily),
    weekly: positivePrice(unit.price_weekly),
    monthly: positivePrice(unit.price_monthly),
    yearly: positivePrice(unit.price_yearly),
  }
  const explicitTypes: RentalType[] = Array.isArray(unit.rental_types)
    ? (unit.rental_types as unknown[]).filter((type: unknown): type is RentalType =>
        RENTAL_TYPES.includes(type as RentalType),
      )
    : []
  const rentalTypes = explicitTypes.length
    ? explicitTypes.filter((type) => prices[type] !== null)
    : RENTAL_TYPES.filter((type) => prices[type] !== null)

  return {
    id: unit.id,
    unitNumber: unit.unit_number || null,
    status: unit.is_locked ? 'locked' : unit.status || 'unknown',
    available: unit.status === 'available' && !unit.is_locked && rentalTypes.length > 0,
    bedrooms: unit.bedrooms === null ? null : Number(unit.bedrooms),
    bathrooms: unit.bathrooms === null ? null : Number(unit.bathrooms),
    area: unit.area_sqm === null ? null : Number(unit.area_sqm),
    amenities: Array.isArray(unit.amenities) ? unit.amenities : [],
    rentalTypes,
    prices,
  }
}

function positivePrice(value: unknown) {
  const price = Number(value)
  return Number.isFinite(price) && price > 0 ? price : null
}
