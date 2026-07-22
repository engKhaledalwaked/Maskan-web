import { getSupabaseClient } from '../utils/supabase'
import { getCurrentUser } from '../utils/auth'
import {
  errorResponse,
  forbiddenResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../utils/helpers'
import {
  BOOST_PRICING_VERSION,
  calculateBoostPackagePrices,
  getEffectiveBoostLevel,
} from '../../shared/boostPricing'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const buildingId = String(getQuery(event).buildingId || '').trim()
  if (!buildingId) {
    return validationErrorResponse({ buildingId: ['العقار مطلوب'] })
  }

  const { data: building, error: buildingError } = await supabase
    .from('buildings')
    .select('id, host_id, name_ar, boost_level, boost_expires_at')
    .eq('id', buildingId)
    .maybeSingle()

  if (buildingError) {
    return errorResponse('BUILDING_FETCH_FAILED', 'تعذّر جلب العقار')
  }
  if (!building || building.host_id !== user.id) return forbiddenResponse()

  const [{ count: unitCount, error: unitsError }, { data, error }] = await Promise.all([
    supabase
      .from('units')
      .select('id', { count: 'exact', head: true })
      .eq('building_id', building.id),
    supabase
      .from('boost_packages')
      .select('id, duration_days, name_ar, name_en, is_active, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ])

  if (unitsError) return errorResponse('UNITS_FETCH_FAILED', 'تعذّر حساب عدد شقق العقار')
  if (error) return errorResponse('PACKAGES_FETCH_FAILED', error.message)

  const normalizedUnitCount = unitCount || 0
  if (normalizedUnitCount < 1) {
    return errorResponse('BOOST_UNIT_COUNT_INVALID', 'لا يمكن تمييز عقار لا يحتوي على شقق')
  }

  const packages = (data || []).flatMap((pkg) => {
    const prices = calculateBoostPackagePrices(normalizedUnitCount, Number(pkg.duration_days))
    if (!prices.ok) return []

    return [{
      ...pkg,
      pricing_version: prices.value.pricingVersion,
      bracket_code: prices.value.bracketCode,
      basic_price_jod: prices.value.basicPriceJod,
      pro_price_jod: prices.value.proPriceJod,
    }]
  })
  const boostLevel = getEffectiveBoostLevel(building.boost_level, building.boost_expires_at)

  return successResponse({
    pricingVersion: BOOST_PRICING_VERSION,
    building: {
      id: building.id,
      name_ar: building.name_ar,
    },
    unitCount: normalizedUnitCount,
    currentBoost: {
      active: Boolean(boostLevel),
      level: boostLevel,
      expiresAt: boostLevel ? building.boost_expires_at : null,
    },
    packages,
  })
})
