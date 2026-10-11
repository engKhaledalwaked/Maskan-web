import type { ApiResponse } from '../../app/types'

export function successResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
  }
}

export function errorResponse(
  code: string,
  message: string,
  details?: Record<string, string[]>
): ApiResponse {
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

export function validationErrorResponse(
  details: Record<string, string[]>
): ApiResponse {
  return errorResponse('VALIDATION_ERROR', 'بيانات غير صالحة', details)
}
export function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}
