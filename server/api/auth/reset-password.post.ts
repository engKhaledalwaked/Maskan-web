import { getSupabaseServiceClient } from '../../utils/supabase'
import { consumeVerifiedOtp } from '../../utils/otp'
import {
  errorResponse,
  successResponse,
  validationErrorResponse,
} from '../../utils/helpers'

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

interface ResetPasswordBody {
  identifier?: string
  channel?: 'phone' | 'email'
  newPassword?: string
  code?: string
}

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) as ResetPasswordBody
  const errors: Record<string, string[]> = {}

  if (!body.identifier?.trim()) errors.identifier = ['رقم الهاتف أو البريد مطلوب']
  if (!body.channel || !['phone', 'email'].includes(body.channel)) {
    errors.channel = ['قناة التحقق غير صالحة']
  }
  if (!body.newPassword || !STRONG_PASSWORD.test(body.newPassword)) {
    errors.newPassword = ['كلمة المرور لا تستوفي شروط الأمان']
  }
  if (!body.code || !/^\d{6}$/.test(body.code.trim())) {
    errors.code = ['رمز التحقق غير صالح']
  }
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const identifier = body.identifier!.trim()
  const normalized = body.channel === 'phone'
    ? normalizeJordanPhone(identifier)
    : identifier.toLowerCase()

  if (body.channel === 'phone' && !/^\+9627\d{8}$/.test(normalized)) {
    return validationErrorResponse({ identifier: ['رقم الهاتف غير صالح'] })
  }
  if (body.channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return validationErrorResponse({ identifier: ['البريد الإلكتروني غير صالح'] })
  }

  const admin = getSupabaseServiceClient()

  const profileRequest = admin
    .from('profiles')
    .select('id')
    .limit(1)

  const { data: profiles, error: profileError } = body.channel === 'phone'
    ? await profileRequest.in('phone', phoneCandidates(normalized))
    : await profileRequest.ilike('email', escapeLikePattern(normalized))

  if (profileError) {
    return errorResponse('PASSWORD_RESET_FAILED', 'تعذّر إكمال الطلب الآن')
  }

  const profile = (profiles as Array<{ id: string }> | null)?.[0]
  if (!profile?.id) {
    return errorResponse('PASSWORD_RESET_FAILED', 'تعذّر التحقق من الحساب أو انتهت صلاحية الرمز')
  }

  const verified = await consumeVerifiedOtp({
    identifier: normalized,
    channel: body.channel!,
    purpose: 'password_reset',
    code: body.code,
  })

  if (!verified) {
    return errorResponse('OTP_NOT_VERIFIED', 'رمز التحقق غير صالح أو منتهي الصلاحية')
  }

  const { error: updateError } = await admin.auth.admin.updateUserById(profile.id, {
    password: body.newPassword,
  })

  if (updateError) {
    return errorResponse('PASSWORD_RESET_FAILED', 'تعذّر إعادة تعيين كلمة المرور')
  }

  return successResponse({ updated: true }, 'تم تعيين كلمة المرور الجديدة')
})

function normalizeJordanPhone(value: string) {
  const digits = value.replace(/[^\d]/g, '')
  if (digits.startsWith('00962')) return `+${digits.slice(2)}`
  if (digits.startsWith('962')) return `+${digits}`
  if (digits.startsWith('07')) return `+962${digits.slice(1)}`
  if (digits.startsWith('7')) return `+962${digits}`
  return value.startsWith('+') ? value : `+${digits}`
}

function phoneCandidates(e164: string) {
  const local = e164.replace(/^\+962/, '')
  return Array.from(new Set([e164, `962${local}`, `0${local}`, local]))
}

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, '\\$&')
}
