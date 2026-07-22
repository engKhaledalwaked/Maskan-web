import { getSupabaseClient } from '../../utils/supabase'
import {
  successResponse,
  errorResponse,
  forbiddenResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'
import { parsePositiveLocalizedNumber } from '../../../shared/numericInput'

type RentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const body = await readBody(event)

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

  const errors: Record<string, string[]> = {}
  const rentalTypes = normalizeRentalTypes(body.rentalTypes)
  const prices = body.prices || {}
  const parsedPrices: Record<RentalType, number | null> = {
    daily: parsePositiveLocalizedNumber(prices.daily),
    weekly: parsePositiveLocalizedNumber(prices.weekly),
    monthly: parsePositiveLocalizedNumber(prices.monthly),
    yearly: parsePositiveLocalizedNumber(prices.yearly),
  }

  if (!body.name || String(body.name).trim().length > 100) {
    errors.name = ['اسم العقار مطلوب ويجب ألا يتجاوز 100 حرف']
  }
  if (!body.description) errors.description = ['وصف العقار مطلوب']
  if (!['residential', 'student', 'tourist'].includes(body.category)) {
    errors.category = ['نوع العقار مطلوب']
  }
  if (!body.addressText && !body.city) errors.addressText = ['موقع العقار مطلوب']
  if (!body.contactPhone) errors.contactPhone = ['رقم التواصل مطلوب']
  if (!rentalTypes.length) errors.rentalTypes = ['اختر نوع إيجار واحد على الأقل']

  rentalTypes.forEach((type) => {
    if (parsedPrices[type] === null) {
      errors[`price_${type}`] = ['السعر مطلوب لكل نوع إيجار محدد']
    }
  })

  if (Object.keys(errors).length) {
    return validationErrorResponse(errors)
  }

  const category = String(body.category)
  const isSingleUnit = body.unitMode !== 'multiple'
  const defaultImage = defaultImageFor(category)
  const images = Array.isArray(body.images) && body.images.length
    ? body.images.filter((image: unknown) => typeof image === 'string')
    : [defaultImage]

  const { data: building, error: buildingError } = await supabase
    .from('buildings')
    .insert({
      host_id: user.id,
      name_ar: String(body.name).trim(),
      description_ar: String(body.description).trim(),
      category,
      address_text: String(body.addressText || body.city || '').trim(),
      latitude: nullableNumber(body.latitude),
      longitude: nullableNumber(body.longitude),
      city: String(body.city || 'إربد').trim(),
      contact_phone: normalizeJordanPhone(String(body.contactPhone)),
      images,
      main_image: images[0],
      is_single_unit: isSingleUnit,
      is_active: true,
      is_featured: false,
    })
    .select('id')
    .single()

  if (buildingError || !building) {
    return errorResponse('CREATE_BUILDING_FAILED', 'تعذر إضافة العقار')
  }

  const floorInputs = isSingleUnit
    ? [{
        floorNumber: Number(body.singleFloorNumber || 0),
        floorLabel: String(body.singleFloorLabel || 'أرضي'),
        unitCount: 1,
      }]
    : normalizeFloors(body.floors)

  for (const floorInput of floorInputs) {
    const { data: floor, error: floorError } = await supabase
      .from('floors')
      .insert({
        building_id: building.id,
        floor_number: floorInput.floorNumber,
        floor_label: floorInput.floorLabel,
      })
      .select('id')
      .single()

    if (floorError || !floor) {
      return errorResponse('CREATE_FLOOR_FAILED', 'تم إنشاء العقار لكن تعذر إنشاء الطوابق')
    }

    const unitRows = Array.from({ length: floorInput.unitCount }, (_, index) => ({
      floor_id: floor.id,
      building_id: building.id,
      unit_number: isSingleUnit ? '1' : `${floorInput.floorNumber}-${index + 1}`,
      price_daily: parsedPrices.daily,
      price_weekly: parsedPrices.weekly,
      price_monthly: parsedPrices.monthly,
      price_yearly: parsedPrices.yearly,
      rental_types: rentalTypes,
      status: 'available',
      bedrooms: Number(body.bedrooms || 1),
      bathrooms: Number(body.bathrooms || 1),
      area_sqm: nullableNumber(body.areaSqm),
      amenities: Array.isArray(body.amenities) ? body.amenities : [],
    }))

    const { error: unitsError } = await supabase.from('units').insert(unitRows)
    if (unitsError) {
      return errorResponse('CREATE_UNITS_FAILED', 'تم إنشاء العقار لكن تعذر إنشاء الشقق')
    }
  }

  return successResponse({ id: building.id }, 'تمت إضافة العقار بنجاح')
})

function normalizeRentalTypes(value: unknown): RentalType[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is RentalType =>
    ['daily', 'weekly', 'monthly', 'yearly'].includes(String(item))
  )
}

function normalizeFloors(value: unknown) {
  if (!Array.isArray(value) || !value.length) {
    return [{ floorNumber: 0, floorLabel: 'أرضي', unitCount: 1 }]
  }

  return value.map((item: any, index) => ({
    floorNumber: Number(item.floorNumber || index),
    floorLabel: String(item.floorLabel || item.floorNumber || index),
    unitCount: Math.max(1, Number(item.unitCount || 1)),
  }))
}

function nullableNumber(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}

function defaultImageFor(category: string) {
  if (category === 'tourist') return '/images/sections/tourist-apartments-rooms.webp'
  if (category === 'student') return '/images/sections/student-housing.webp'
  return '/images/sections/residential-apartments.webp'
}
