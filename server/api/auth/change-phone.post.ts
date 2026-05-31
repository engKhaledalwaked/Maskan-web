import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { consumeVerifiedOtp } from '../../utils/otp'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'

interface Body {
  newPhone?: string
  code?: string
}

function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as Body

  const errors: Record<string, string[]> = {}
  if (!body.newPhone) errors.newPhone = ['رقم الهاتف الجديد مطلوب']
  if (!body.code || body.code.trim().length !== 6) errors.code = ['رمز التحقق مطلوب']
  if (Object.keys(errors).length > 0) return validationErrorResponse(errors)

  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Phone change requires the OTP to be verified on the user's *email* (per spec)
  const email = user.email
  if (!email) {
    return errorResponse('EMAIL_REQUIRED', 'يجب إضافة بريد إلكتروني قبل تغيير رقم الهاتف')
  }

  const verified = await consumeVerifiedOtp({
    identifier: email,
    channel: 'email',
    purpose: 'phone_change',
    code: body.code,
  })
  if (!verified) {
    return errorResponse('OTP_NOT_VERIFIED', 'رمز التحقق غير صالح أو منتهي الصلاحية')
  }

  const newPhone = normalizeJordanPhone(body.newPhone!)
  const admin = getSupabaseServiceClient()
  const { error: updateErr } = await admin.auth.admin.updateUserById(user.id, {
    phone: newPhone,
  })
  if (updateErr) {
    return errorResponse('PHONE_UPDATE_FAILED', updateErr.message)
  }

  await admin
    .from('profiles')
    .update({ phone: newPhone })
    .eq('id', user.id)

  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  return successResponse({ user: profile }, 'تم تغيير رقم الهاتف بنجاح')
})
