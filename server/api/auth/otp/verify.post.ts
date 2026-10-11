import { invokeEdgeFunction } from '../../../utils/edge-functions'
import { errorResponse, successResponse, validationErrorResponse } from '../../../utils/helpers'

interface VerifyOtpBody {
  identifier?: string
  channel?: 'phone' | 'email'
  purpose?: string
  code?: string
}

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as VerifyOtpBody

  const errors: Record<string, string[]> = {}
  if (!body.identifier) errors.identifier = ['الحقل مطلوب']
  if (!body.channel || !['phone', 'email'].includes(body.channel)) {
    errors.channel = ['قناة غير صالحة']
  }
  if (!body.purpose) errors.purpose = ['الغرض مطلوب']
  if (!body.code || body.code.trim().length !== 6) {
    errors.code = ['الرمز يجب أن يكون 6 خانات']
  }
  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors)
  }

  try {
    const data = await invokeEdgeFunction<{
      success: boolean
      otp_id?: string
      target?: string
      error?: string
      attempts_remaining?: number
    }>('verify-otp', {
      body: {
        identifier: body.identifier,
        channel: body.channel,
        purpose: body.purpose,
        code: body.code,
      },
    })

    if (!data.success) {
      return errorResponse(
        codeFor(data.error || ''),
        messageFor(data.error || ''),
        data.attempts_remaining !== undefined ? { attemptsRemaining: [String(data.attempts_remaining)] } : undefined,
      )
    }

    return successResponse({
      otpId: data.otp_id,
      target: data.target,
    })
  } catch (err: any) {
    const code = err?.data?.error || ''
    return errorResponse(codeFor(code), messageFor(code) || err?.statusMessage || 'تعذّر التحقق من الرمز')
  }
})

function codeFor(error: string) {
  switch (error) {
    case 'invalid_code':
      return 'OTP_INVALID'
    case 'expired':
      return 'OTP_EXPIRED'
    case 'too_many_attempts':
      return 'OTP_TOO_MANY'
    case 'not_found':
      return 'OTP_NOT_FOUND'
    default:
      return 'OTP_VERIFY_FAILED'
  }
}

function messageFor(error: string) {
  switch (error) {
    case 'invalid_code':
      return 'الرمز غير صحيح'
    case 'expired':
      return 'انتهت صلاحية الرمز'
    case 'too_many_attempts':
      return 'محاولات كثيرة، أعد طلب الرمز'
    case 'not_found':
      return 'لم يتم العثور على رمز نشط'
    default:
      return ''
  }
}
