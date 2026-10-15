import type { ApiResponse } from '../../app/types'

export function successResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
  }
}

export function errorResponse(code: string, message: string, details?: Record<string, string[]>): ApiResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
  }
}

export function unauthorizedResponse(): ApiResponse {
  return errorResponse('UNAUTHORIZED', 'غير مصرح بالوصول')
}

export function forbiddenResponse(): ApiResponse {
  return errorResponse('FORBIDDEN', 'الوصول مرفوض')
}

export function notFoundResponse(resource: string = 'المورد'): ApiResponse {
  return errorResponse('NOT_FOUND', `${resource} غير موجود`)
}

export function validationErrorResponse(details: Record<string, string[]>): ApiResponse {
  return errorResponse('VALIDATION_ERROR', 'بيانات غير صالحة', details)
}
export function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}

/** True for a Jordanian mobile number in E.164 form (+9627XXXXXXXX). */
export function isJordanMobile(e164: string) {
  return /^\+9627\d{8}$/.test(e164)
}

/** Formats a stored phone may have been saved in, for tolerant lookups. */
export function phoneLookupCandidates(e164: string) {
  const local = e164.replace(/^\+962/, '')
  return Array.from(new Set([e164, `962${local}`, `0${local}`, local]))
}
