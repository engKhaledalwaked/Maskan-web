import { requireHost } from '../../../utils/auth'
import {
  errorResponse,
  normalizeJordanPhone,
  notFoundResponse,
  successResponse,
  validationErrorResponse,
} from '../../../utils/helpers'
import { LISTING_CATEGORIES, normalizeRentalTypes, parsePrices } from '../../../utils/listings'

const UNIT_STATUSES = ['available', 'occupied', 'maintenance']

/**
 * Edits a listing's main details and each unit's prices, rental types and status.
 * Editing does not republish or extend the listing window.
 */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response
  const { supabase, user } = access

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')
  const body = await readBody(event)

  const { data: building } = await supabase
    .from('buildings')
    .select('id, images')
    .eq('id', id)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!building) return notFoundResponse('العقار')

  const errors: Record<string, string[]> = {}
  const name = String(body.name || '').trim()
  const description = String(body.description || '').trim()
  const city = String(body.city || '').trim()
  const addressText = String(body.addressText || '').trim()
  const contactPhone = String(body.contactPhone || '').trim()
  if (!name || name.length > 100) errors.name = ['اسم العقار مطلوب ويجب ألا يتجاوز 100 حرف']
  if (!description) errors.description = ['وصف العقار مطلوب']
  if (!LISTING_CATEGORIES.includes(body.category)) errors.category = ['نوع العقار مطلوب']
  if (!addressText && !city) errors.addressText = ['موقع العقار مطلوب']
  if (!contactPhone) errors.contactPhone = ['رقم التواصل مطلوب']

  const images = Array.isArray(body.images)
    ? body.images.filter((image: unknown) => typeof image === 'string' && image)
    : building.images || []
  if (!images.length) errors.images = ['أضف صورة واحدة على الأقل']

  const { data: ownedUnits } = await supabase.from('units').select('id').eq('building_id', id)
  const ownedUnitIds = new Set((ownedUnits || []).map((unit: any) => unit.id))
  const unitUpdates = (Array.isArray(body.units) ? body.units : [])
    .filter((unit: any) => ownedUnitIds.has(unit?.id))
    .map((unit: any) => {
      const rentalTypes = normalizeRentalTypes(unit.rentalTypes)
      const parsed = parsePrices(unit.prices)
      if (!rentalTypes.length) errors[`unit_${unit.id}`] = ['اختر نوع إيجار واحد على الأقل لكل شقة']
      if (rentalTypes.some((type) => parsed[type] === null)) {
        errors[`unit_${unit.id}`] = ['السعر مطلوب لكل نوع إيجار محدد']
      }
      if (!UNIT_STATUSES.includes(unit.status)) errors[`unit_${unit.id}`] = ['حالة الشقة غير صالحة']
      return {
        id: unit.id as string,
        rental_types: rentalTypes,
        price_daily: rentalTypes.includes('daily') ? parsed.daily : null,
        price_weekly: rentalTypes.includes('weekly') ? parsed.weekly : null,
        price_monthly: rentalTypes.includes('monthly') ? parsed.monthly : null,
        price_yearly: rentalTypes.includes('yearly') ? parsed.yearly : null,
        status: unit.status as string,
      }
    })

  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const { error: buildingError } = await supabase
    .from('buildings')
    .update({
      name_ar: name,
      description_ar: description,
      category: body.category,
      city: city || null,
      address_text: addressText || city,
      contact_phone: normalizeJordanPhone(contactPhone),
      images,
      main_image: images[0],
    })
    .eq('id', id)
    .eq('host_id', user.id)
  if (buildingError) return errorResponse('UPDATE_FAILED', 'تعذر حفظ تعديلات الإعلان')

  for (const unit of unitUpdates) {
    const { id: unitId, ...changes } = unit
    const { error } = await supabase.from('units').update(changes).eq('id', unitId).eq('building_id', id)
    if (error) return errorResponse('UNIT_UPDATE_FAILED', 'تم حفظ بيانات الإعلان لكن تعذر تحديث بعض الشقق')
  }

  return successResponse({ id }, 'تم حفظ التعديلات')
})
