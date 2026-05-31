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
  newEmail?: string
  code?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as Body

  const errors: Record<string, string[]> = {}
  if (!body.newEmail || !EMAIL_RE.test(body.newEmail)) errors.newEmail = ['بريد إلكتروني غير صالح']
  if (!body.code || body.code.trim().length !== 6) errors.code = ['رمز التحقق مطلوب']
  if (Object.keys(errors).length > 0) return validationErrorResponse(errors)

  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Email change requires the OTP to be verified on the user's *phone*
  const phone = (user.phone as string) || (user.user_metadata as any)?.phone
  if (!phone) {
    return errorResponse('PHONE_REQUIRED', 'يجب وجود رقم هاتف موثّق قبل تغيير البريد')
  }

  const verified = await consumeVerifiedOtp({
    identifier: phone,
    channel: 'phone',
    purpose: 'email_change',
    code: body.code,
  })
  if (!verified) {
    return errorResponse('OTP_NOT_VERIFIED', 'رمز التحقق غير صالح أو منتهي الصلاحية')
  }

  const newEmail = body.newEmail!.trim().toLowerCase()
  const admin = getSupabaseServiceClient()
  const { error: updateErr } = await admin.auth.admin.updateUserById(user.id, {
    email: newEmail,
    email_confirm: true,
  })
  if (updateErr) {
    return errorResponse('EMAIL_UPDATE_FAILED', updateErr.message)
  }

  await admin
    .from('profiles')
    .update({ email: newEmail })
    .eq('id', user.id)

  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  return successResponse({ user: profile }, 'تم تغيير البريد الإلكتروني بنجاح')
})
