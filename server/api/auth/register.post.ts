import { getSupabaseRefreshClient, getSupabaseServiceClient } from '../../utils/supabase'
import { claimRentalInvitesForNewTenant } from '../../utils/external-properties'
import { consumeVerifiedOtp } from '../../utils/otp'
import { successResponse, errorResponse, validationErrorResponse, normalizeJordanPhone } from '../../utils/helpers'

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/
const ALLOWED_INTERESTS = new Set(['student', 'tourist', 'residential'])

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const errors: Record<string, string[]> = {}

  const phoneE164 = normalizeJordanPhone(String(body.phone || ''))
  const firstName = String(body.firstName || '').trim()
  const lastName = String(body.lastName || '').trim()
  const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().toLowerCase() : undefined

  if (!/^\+9627\d{8}$/.test(phoneE164)) {
    errors.phone = ['رقم الهاتف مطلوب']
  }

  if (!body.password || !STRONG_PASSWORD.test(body.password)) {
    errors.password = ['كلمة المرور لا تستوفي شروط الأمان']
  }

  if (!firstName || firstName.length > 80) {
    errors.firstName = ['الاسم الأول مطلوب']
  }

  if (!lastName || lastName.length > 80) {
    errors.lastName = ['الاسم الأخير مطلوب']
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ['البريد الإلكتروني غير صالح']
  }

  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors)
  }

  // Confirm OTP for the phone number was verified.
  const phoneVerified = await consumeVerifiedOtp({
    identifier: phoneE164,
    channel: 'phone',
    purpose: 'registration',
  })
  if (!phoneVerified) {
    return errorResponse('OTP_REQUIRED', 'يجب التحقق من رقم الهاتف عبر رمز التحقق قبل إنشاء الحساب')
  }

  const supabase = getSupabaseRefreshClient()

  const { data, error } = await supabase.auth.signUp({
    phone: phoneE164,
    password: body.password,
    options: {
      data: {
        first_name: firstName,
        last_name: lastName,
        // Public registration always creates a tenant. Host access is granted
        // only through the separately reviewed host-request workflow.
        role: 'tenant',
        phone: phoneE164,
        email: email || null,
        primary_interest: Array.isArray(body.interests)
          ? body.interests.filter(
              (value: unknown): value is string => typeof value === 'string' && ALLOWED_INTERESTS.has(value),
            )
          : [],
      },
    },
  })

  if (error) {
    return errorResponse('REGISTRATION_FAILED', error.message)
  }

  // Owners may have invited this number before the tenant joined; ask them now.
  try {
    await claimRentalInvitesForNewTenant(getSupabaseServiceClient(), phoneE164)
  } catch (inviteError) {
    console.error('[auth/register] Could not deliver pending rental invites', inviteError)
  }

  return successResponse(
    {
      session: data.session,
      user: data.user,
    },
    'تم إنشاء الحساب بنجاح',
  )
})
