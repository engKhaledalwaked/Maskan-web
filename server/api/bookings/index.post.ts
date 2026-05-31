import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'

interface Body {
  unitId?: string
  rentalType?: 'daily' | 'weekly' | 'monthly' | 'yearly'
  startDate?: string
  endDate?: string
}

const RENTAL_TYPES = ['daily', 'weekly', 'monthly', 'yearly']

const PRICE_FIELDS: Record<string, string> = {
  daily: 'price_daily',
  weekly: 'price_weekly',
  monthly: 'price_monthly',
  yearly: 'price_yearly',
}

function unitsBetween(rentalType: string, start: Date, end: Date): number {
  const dayMs = 86400_000
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / dayMs))
  if (rentalType === 'daily') return days
  if (rentalType === 'weekly') return Math.max(1, Math.ceil(days / 7))
  if (rentalType === 'monthly') return Math.max(1, Math.ceil(days / 30))
  if (rentalType === 'yearly') return Math.max(1, Math.ceil(days / 365))
  return 1
}

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = (await readBody(event)) as Body
  const errors: Record<string, string[]> = {}
  if (!body.unitId) errors.unitId = ['الشقة مطلوبة']
  if (!body.rentalType || !RENTAL_TYPES.includes(body.rentalType)) {
    errors.rentalType = ['نوع الإيجار غير صالح']
  }
  if (!body.startDate) errors.startDate = ['تاريخ البداية مطلوب']
  if (!body.endDate) errors.endDate = ['تاريخ النهاية مطلوب']
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const start = new Date(body.startDate!)
  const end = new Date(body.endDate!)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return validationErrorResponse({ endDate: ['تاريخ النهاية يجب أن يكون بعد تاريخ البداية'] })
  }
  if (start.getTime() < Date.now() - 86400_000) {
    return validationErrorResponse({ startDate: ['تاريخ البداية لا يمكن أن يكون في الماضي'] })
  }

  const priceField = PRICE_FIELDS[body.rentalType!]
  const { data: unit, error: unitErr } = await supabase
    .from('units')
    .select(`id, building_id, status, is_locked, ${priceField}`)
    .eq('id', body.unitId)
    .maybeSingle()

  if (unitErr) return errorResponse('UNIT_LOOKUP_FAILED', unitErr.message)
  if (!unit) return errorResponse('UNIT_NOT_FOUND', 'لم يتم العثور على الشقة')
  if (unit.status !== 'available') {
    return errorResponse('UNIT_UNAVAILABLE', 'الشقة غير متاحة للحجز حالياً')
  }
  if (unit.is_locked) {
    return errorResponse('UNIT_LOCKED', 'الشقة مقفلة حالياً لمعالجة حجز آخر')
  }

  const unitPrice = Number((unit as any)[priceField])
  if (!unitPrice) {
    return errorResponse('PRICE_UNAVAILABLE', 'لا يتوفر سعر لهذا النوع من الإيجار')
  }

  const totalPrice = +(unitPrice * unitsBetween(body.rentalType!, start, end)).toFixed(2)

  const { data: bookingId, error: rpcErr } = await supabase.rpc('initiate_booking_with_lock', {
    p_unit_id: unit.id,
    p_tenant_id: user.id,
    p_rental_type: body.rentalType,
    p_start_date: body.startDate,
    p_end_date: body.endDate,
    p_total_price: totalPrice,
  })

  if (rpcErr) return errorResponse('BOOKING_FAILED', rpcErr.message)

  return successResponse({ bookingId, totalPrice }, 'تم إنشاء طلب الحجز')
})
