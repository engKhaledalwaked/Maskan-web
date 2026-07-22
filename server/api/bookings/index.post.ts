import { getSupabaseClient } from '../../utils/supabase'
import { isPublicDemoCatalogId } from '../../../shared/demoProperties'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  forbiddenResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'
import {
  MINIMUM_STAY_DAYS,
  ammanTodayIso,
  dateOnlyToDayIndex,
  estimatedBookingTotal,
  stayLengthInDays,
  type BookingRentalType,
} from '../../../shared/bookingDates'

interface Body {
  unitId?: string
  rentalType?: BookingRentalType
  startDate?: string
  endDate?: string
}

const RENTAL_TYPES: BookingRentalType[] = ['daily', 'weekly', 'monthly', 'yearly']

const PRICE_FIELDS: Record<BookingRentalType, 'price_daily' | 'price_weekly' | 'price_monthly' | 'price_yearly'> = {
  daily: 'price_daily',
  weekly: 'price_weekly',
  monthly: 'price_monthly',
  yearly: 'price_yearly',
}

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Gate: tenants must have their national ID (front + back) on file before booking.
  const { data: idProfile } = await supabase
    .from('profiles')
    .select('role, is_active, id_front_path, id_back_path')
    .eq('id', user.id)
    .maybeSingle()

  if (idProfile?.role !== 'tenant' || !idProfile.is_active) {
    return forbiddenResponse()
  }

  if (!idProfile?.id_front_path || !idProfile?.id_back_path) {
    return errorResponse('ID_REQUIRED', 'يجب إضافة صورة الهوية الشخصية (الوجهين) قبل الحجز')
  }

  const body = (await readBody(event)) as Body
  const errors: Record<string, string[]> = {}
  if (!body.unitId) errors.unitId = ['الشقة مطلوبة']
  if (!body.rentalType || !RENTAL_TYPES.includes(body.rentalType as BookingRentalType)) {
    errors.rentalType = ['نوع الإيجار غير صالح']
  }
  if (!body.startDate) errors.startDate = ['تاريخ البداية مطلوب']
  if (!body.endDate) errors.endDate = ['تاريخ النهاية مطلوب']
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const rentalType = body.rentalType as BookingRentalType
  const startDay = dateOnlyToDayIndex(body.startDate!)
  const endDay = dateOnlyToDayIndex(body.endDate!)
  if (startDay === null || endDay === null || endDay <= startDay) {
    return validationErrorResponse({ endDate: ['تاريخ النهاية يجب أن يكون بعد تاريخ البداية'] })
  }
  const todayInAmman = dateOnlyToDayIndex(ammanTodayIso())!
  if (startDay < todayInAmman) {
    return validationErrorResponse({ startDate: ['تاريخ البداية لا يمكن أن يكون في الماضي'] })
  }
  const stayDays = stayLengthInDays(body.startDate!, body.endDate!)
  if (stayDays < MINIMUM_STAY_DAYS[rentalType]) {
    return validationErrorResponse({
      endDate: [`الحد الأدنى لهذا النوع من الإيجار هو ${MINIMUM_STAY_DAYS[rentalType]} يوم`],
    })
  }

  const priceField = PRICE_FIELDS[rentalType]
  const { data: rawUnit, error: unitErr } = await supabase
    .from('units')
    .select(`
      id,
      building_id,
      status,
      is_locked,
      rental_types,
      price_daily,
      price_weekly,
      price_monthly,
      price_yearly,
      building:buildings (id, host_id, is_active, name_ar, name_en)
    `)
    .eq('id', body.unitId)
    .maybeSingle()

  if (unitErr) return errorResponse('UNIT_LOOKUP_FAILED', unitErr.message)
  const unit = rawUnit as any
  if (!unit) return errorResponse('UNIT_NOT_FOUND', 'لم يتم العثور على الشقة')
  if (unit.status !== 'available') {
    return errorResponse('UNIT_UNAVAILABLE', 'الشقة غير متاحة للحجز حالياً')
  }
  if (unit.is_locked) {
    return errorResponse('UNIT_LOCKED', 'الشقة مقفلة حالياً لمعالجة حجز آخر')
  }
  const building = Array.isArray((unit as any).building)
    ? (unit as any).building[0]
    : (unit as any).building
  if (!building?.is_active) {
    return errorResponse('PROPERTY_UNAVAILABLE', 'العقار غير متاح للحجز حالياً')
  }
  if (isDemoBuilding(building)) {
    return errorResponse('DEMO_PROPERTY', 'هذا إعلان تجريبي ولا يقبل طلبات حجز حقيقية')
  }

  const allowedRentalTypes = Array.isArray((unit as any).rental_types)
    ? (unit as any).rental_types
    : []
  if (allowedRentalTypes.length && !allowedRentalTypes.includes(rentalType)) {
    return validationErrorResponse({ rentalType: ['نوع الإيجار غير متاح لهذه الشقة'] })
  }

  const unitPrice = Number((unit as any)[priceField])
  if (!unitPrice) {
    return errorResponse('PRICE_UNAVAILABLE', 'لا يتوفر سعر لهذا النوع من الإيجار')
  }

  const totalPrice = estimatedBookingTotal(
    unitPrice,
    rentalType,
    body.startDate!,
    body.endDate!,
  )

  const { data: bookingId, error: rpcErr } = await supabase.rpc('initiate_booking_with_lock', {
    p_unit_id: unit.id,
    p_tenant_id: user.id,
    p_rental_type: rentalType,
    p_start_date: body.startDate,
    p_end_date: body.endDate,
    p_total_price: totalPrice,
  })

  if (rpcErr) return errorResponse('BOOKING_FAILED', rpcErr.message)

  // The reference code is assigned by a DB trigger on insert; read it back.
  const { data: created } = await supabase
    .from('bookings')
    .select('booking_code, total_price')
    .eq('id', bookingId)
    .maybeSingle()

  return successResponse(
    { bookingId, bookingCode: created?.booking_code || null, totalPrice: Number(created?.total_price || totalPrice) },
    'تم إنشاء طلب الحجز',
  )
})

function isDemoBuilding(building: Record<string, any>) {
  const name = [building.name_ar, building.name_en].filter(Boolean).join(' ')
  return isPublicDemoCatalogId(building.id)
    || /(?:^|\s)(?:تجريبي(?:ة)?|demo)(?:\s|$)/i.test(name)
}
