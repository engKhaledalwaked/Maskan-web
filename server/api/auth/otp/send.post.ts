import { invokeEdgeFunction } from '../../../utils/edge-functions'
import {
  errorResponse,
  successResponse,
  validationErrorResponse,
} from '../../../utils/helpers'

interface SendOtpBody {
  identifier?: string
  channel?: 'phone' | 'email'
  purpose?: 'registration' | 'password_change' | 'password_reset' | 'phone_change' | 'email_change'
}

const PURPOSES = ['registration', 'password_change', 'password_reset', 'phone_change', 'email_change']

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as SendOtpBody

  const errors: Record<string, string[]> = {}
  if (!body.identifier) errors.identifier = ['الحقل مطلوب']
  if (!body.channel || !['phone', 'email'].includes(body.channel)) {
    errors.channel = ['قناة غير صالحة']
  }
  if (!body.purpose || !PURPOSES.includes(body.purpose)) {
    errors.purpose = ['الغرض غير صالح']
  }
  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors)
  }

  try {
    const data = await invokeEdgeFunction<{
      success: boolean
      expires_at?: string
      target?: string
      error?: string
      retry_after?: number
    }>('send-otp', {
      body: {
        identifier: body.identifier,
        channel: body.channel,
        purpose: body.purpose,
      },
    })

    if (!data.success) {
      return errorResponse('OTP_SEND_FAILED', data.error || 'تعذّر إرسال رمز التحقق')
    }

    return successResponse({
      expiresAt: data.expires_at,
      target: data.target,
    })
  } catch (err: any) {
    const code = err?.data?.error || 'OTP_SEND_FAILED'
    if (code === 'rate_limited') {
      return errorResponse('OTP_RATE_LIMITED', 'يرجى الانتظار قبل طلب رمز جديد')
    }
    return errorResponse('OTP_SEND_FAILED', err?.statusMessage || 'تعذّر إرسال رمز التحقق')
  }
})
