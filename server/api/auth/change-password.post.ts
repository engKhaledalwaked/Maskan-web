import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { consumeVerifiedOtp } from '../../utils/otp'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'

const STRONG_PW = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

interface Body {
  currentPassword?: string
  newPassword?: string
  code?: string
}

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as Body

  const errors: Record<string, string[]> = {}
  if (!body.currentPassword) errors.currentPassword = ['كلمة المرور الحالية مطلوبة']
  if (!body.newPassword || !STRONG_PW.test(body.newPassword)) {
    errors.newPassword = ['كلمة المرور لا تستوفي الشروط']
  }
  if (!body.code || body.code.trim().length !== 6) {
    errors.code = ['رمز التحقق مطلوب']
  }
  if (Object.keys(errors).length > 0) return validationErrorResponse(errors)

  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Verify current password by attempting a phone-or-email signIn
  const phone = (user.phone as string) || (user.user_metadata as any)?.phone
  const email = user.email
  let signInError: any = null
  if (phone) {
    const r = await supabase.auth.signInWithPassword({ phone, password: body.currentPassword! })
    signInError = r.error
  } else if (email) {
    const r = await supabase.auth.signInWithPassword({ email, password: body.currentPassword! })
    signInError = r.error
  } else {
    return errorResponse('NO_IDENTIFIER', 'لا يوجد رقم هاتف أو بريد لإعادة المصادقة')
  }
  if (signInError) {
    return errorResponse('CURRENT_PASSWORD_INVALID', 'كلمة المرور الحالية غير صحيحة')
  }

  // Confirm OTP was verified
  const verified = await consumeVerifiedOtp({
    identifier: phone || email!,
    channel: phone ? 'phone' : 'email',
    purpose: 'password_change',
    code: body.code,
  })
  if (!verified) {
    return errorResponse('OTP_NOT_VERIFIED', 'رمز التحقق غير صالح أو منتهي الصلاحية')
  }

  const admin = getSupabaseServiceClient()
  const { error: updateErr } = await admin.auth.admin.updateUserById(user.id, {
    password: body.newPassword,
  })
  if (updateErr) {
    return errorResponse('PASSWORD_UPDATE_FAILED', updateErr.message)
  }

  return successResponse({ updated: true }, 'تم تغيير كلمة المرور بنجاح')
})
