import { getSupabaseClient } from '../../../utils/supabase'
import { getCurrentUser } from '../../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
  notFoundResponse,
} from '../../../utils/helpers'
import { reviewWindowBounds } from '~~/shared/reviewWindow'

interface Body {
  rating?: number
  comment?: string
  bookingId?: string
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')

  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = (await readBody(event)) as Body
  const errors: Record<string, string[]> = {}
  const rating = Number(body.rating)
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    errors.rating = ['التقييم يجب أن يكون من 1 إلى 5']
  }
  if (!body.bookingId) errors.bookingId = ['الحجز مطلوب لكتابة التقييم']
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  // Validate the booking belongs to this user, is for this building, and completed.
  const { data: booking, error: bookingErr } = await supabase
    .from('bookings')
    .select('id, tenant_id, building_id, status, start_date, end_date')
    .eq('id', body.bookingId)
    .maybeSingle()

  if (bookingErr) return errorResponse('BOOKING_LOOKUP_FAILED', bookingErr.message)
  if (!booking) return notFoundResponse('الحجز')
  if (booking.tenant_id !== user.id) return errorResponse('FORBIDDEN', 'لا يمكن تقييم حجز ليس لك')
  if (booking.building_id !== id) return errorResponse('MISMATCH', 'الحجز لا يخص هذا العقار')
  if (!['completed', 'confirmed'].includes(booking.status)) {
    return errorResponse('INVALID_STATE', 'لا يمكن التقييم على حجز غير مؤكد')
  }

  // Review window: open throughout the stay and for one week after it ends.
  const now = Date.now()
  const { startMs, closesAtMs } = reviewWindowBounds(booking)

  if (Number.isFinite(startMs) && now < startMs) {
    return errorResponse('TOO_EARLY', 'لا يمكنك التقييم قبل بدء فترة الحجز')
  }
  if (Number.isFinite(closesAtMs) && now > closesAtMs) {
    return errorResponse('WINDOW_CLOSED', 'انتهت فترة التقييم — يمكن التقييم حتى أسبوع بعد انتهاء الحجز')
  }

  // One review per booking — DB enforces this via UNIQUE constraint.
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      building_id: id,
      reviewer_id: user.id,
      booking_id: booking.id,
      rating,
      comment: typeof body.comment === 'string' ? body.comment.trim().slice(0, 1000) : null,
    })
    .select('id, rating, comment, created_at')
    .single()

  if (error) {
    if ((error.code || '').toString() === '23505') {
      return errorResponse('ALREADY_REVIEWED', 'لقد قمت بتقييم هذا الحجز مسبقاً')
    }
    return errorResponse('REVIEW_FAILED', error.message)
  }

  return successResponse({ review: data }, 'تم نشر التقييم')
})
