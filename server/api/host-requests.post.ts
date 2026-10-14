import { createHash } from 'node:crypto'
import { getSupabaseServiceClient } from '../utils/supabase'
import { consumeVerifiedOtp } from '../utils/otp'
import { errorResponse, successResponse, validationErrorResponse, normalizeJordanPhone } from '../utils/helpers'

export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)

  if (!parts?.length) {
    return validationErrorResponse({ form: ['بيانات الطلب مطلوبة'] })
  }

  // Text fields only: identity documents are no longer requested or stored.
  const fields = new Map<string, string>()
  for (const part of parts) {
    if (part.name && !part.filename) fields.set(part.name, part.data.toString('utf8').trim())
  }

  const errors: Record<string, string[]> = {}
  const firstName = fields.get('firstName') || ''
  const lastName = fields.get('lastName') || ''
  const phone = normalizeJordanPhone(fields.get('phone') || '')
  const email = fields.get('email') || null
  const password = fields.get('password') || ''

  if (!firstName) errors.firstName = ['الاسم الأول مطلوب']
  if (!lastName) errors.lastName = ['الاسم الأخير مطلوب']
  if (!phone || phone.length < 10) errors.phone = ['رقم الهاتف مطلوب']
  if (!password || password.length < 8) errors.password = ['كلمة المرور يجب أن تكون 8 أحرف على الأقل']

  if (Object.keys(errors).length) {
    return validationErrorResponse(errors)
  }

  // Confirm OTP for the phone number was verified.
  const phoneVerified = await consumeVerifiedOtp({
    identifier: phone,
    channel: 'phone',
    purpose: 'registration',
  })
  if (!phoneVerified) {
    return errorResponse('OTP_REQUIRED', 'يجب التحقق من رقم الهاتف عبر رمز التحقق قبل إرسال الطلب')
  }

  if (email) {
    const emailVerified = await consumeVerifiedOtp({
      identifier: email,
      channel: 'email',
      purpose: 'registration',
    })
    if (!emailVerified) {
      return errorResponse('OTP_REQUIRED', 'يجب التحقق من البريد الإلكتروني عبر رمز التحقق قبل إرسال الطلب')
    }
  }

  let supabase
  try {
    supabase = getSupabaseServiceClient()
  } catch (error: any) {
    return errorResponse('SERVICE_ROLE_REQUIRED', error.statusMessage || 'إعدادات الخادم غير مكتملة')
  }

  const { data, error } = await supabase
    .from('host_requests')
    .insert({
      first_name: firstName,
      last_name: lastName,
      phone,
      email,
      password_hash: hashPendingPassword(password),
      status: 'pending',
    })
    .select('id, status, created_at')
    .single()

  if (error) {
    return errorResponse('HOST_REQUEST_FAILED', error.message)
  }

  return successResponse({ request: data }, 'تم إرسال طلب المالك بنجاح')
})

function hashPendingPassword(password: string) {
  return createHash('sha256').update(password).digest('hex')
}
