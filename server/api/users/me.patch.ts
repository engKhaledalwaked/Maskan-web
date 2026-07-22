import { getSupabaseClient } from '../../utils/supabase'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'
import { isDatabaseSchemaMissingError } from '../../utils/properties'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const body = await readBody(event)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorizedResponse()
  }

  const errors: Record<string, string[]> = {}
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : undefined
  const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : undefined
  const preferredLanguage = body.preferredLanguage
  const preferredTheme = body.preferredTheme

  if (firstName !== undefined && !firstName) errors.firstName = ['الاسم الأول مطلوب']
  if (lastName !== undefined && !lastName) errors.lastName = ['الاسم الأخير مطلوب']
  if (preferredLanguage && !['ar', 'en'].includes(preferredLanguage)) {
    errors.preferredLanguage = ['اللغة غير مدعومة']
  }
  if (preferredTheme && !['light', 'dark'].includes(preferredTheme)) {
    errors.preferredTheme = ['المظهر غير مدعوم']
  }

  // ID document paths must live in the user's own folder of the private bucket.
  const idFrontPath = typeof body.idFrontPath === 'string' ? body.idFrontPath : undefined
  const idBackPath = typeof body.idBackPath === 'string' ? body.idBackPath : undefined
  const ownsPath = (path: string) => path.startsWith(`${user.id}/`)
  if (idFrontPath !== undefined && !ownsPath(idFrontPath)) errors.idFrontPath = ['مسار صورة الهوية غير صالح']
  if (idBackPath !== undefined && !ownsPath(idBackPath)) errors.idBackPath = ['مسار صورة الهوية غير صالح']

  if (Object.keys(errors).length) {
    return validationErrorResponse(errors)
  }

  const profilePatch: Record<string, unknown> = {}
  if (firstName !== undefined) profilePatch.first_name = firstName
  if (lastName !== undefined) profilePatch.last_name = lastName
  if (typeof body.email === 'string') profilePatch.email = body.email.trim() || null
  if (typeof body.avatar === 'string') profilePatch.avatar_url = body.avatar
  if (preferredLanguage) profilePatch.preferred_language = preferredLanguage
  if (preferredTheme) profilePatch.preferred_theme = preferredTheme
  if (idFrontPath !== undefined) profilePatch.id_front_path = idFrontPath
  if (idBackPath !== undefined) profilePatch.id_back_path = idBackPath
  if (idFrontPath !== undefined || idBackPath !== undefined) {
    profilePatch.id_uploaded_at = new Date().toISOString()
  }
  if (idFrontPath && idBackPath) {
    profilePatch.identity_verification_status = 'pending'
    profilePatch.identity_rejection_reason = null
  }

  if (!Object.keys(profilePatch).length) {
    return successResponse({ user: mapUser(user, null) })
  }

  let { data: profile, error: profileError } = await supabase
    .from('profiles')
    .update(profilePatch)
    .eq('id', user.id)
    .select('*')
    .single()

  // During a rolling deployment the web server may arrive just before
  // migration 024. Keep saving the ID paths through the legacy schema, then
  // derive `pending` from the presence of both documents until the migration
  // is applied.
  if (profileError && isIdentityStatusSchemaMissing(profileError)) {
    const legacyPatch = { ...profilePatch }
    delete legacyPatch.identity_verification_status
    delete legacyPatch.identity_rejection_reason

    const legacyResult = await supabase
      .from('profiles')
      .update(legacyPatch)
      .eq('id', user.id)
      .select('*')
      .single()
    profile = legacyResult.data
    profileError = legacyResult.error
  }

  if (profileError && !isDatabaseSchemaMissingError(profileError)) {
    return errorResponse('PROFILE_UPDATE_FAILED', profileError.message)
  }

  if (profileError && isDatabaseSchemaMissingError(profileError)) {
    const metadata = user.user_metadata || {}
    const { data: updated, error: updateError } = await supabase.auth.updateUser({
      data: {
        ...metadata,
        first_name: firstName ?? metadata.first_name,
        last_name: lastName ?? metadata.last_name,
        email: body.email ?? metadata.email,
        avatar_url: body.avatar ?? metadata.avatar_url,
        preferred_language: preferredLanguage ?? metadata.preferred_language,
        preferred_theme: preferredTheme ?? metadata.preferred_theme,
      },
    })

    if (updateError) {
      return errorResponse('PROFILE_UPDATE_FAILED', updateError.message)
    }

    return successResponse({ user: mapUser(updated.user, null) }, 'تم تحديث الحساب')
  }

  return successResponse({ user: mapUser(user, profile) }, 'تم تحديث الحساب')
})

function mapUser(user: any, profile: any) {
  const metadata = user?.user_metadata || {}

  const hasIdDocuments = Boolean(profile?.id_front_path && profile?.id_back_path)
  const identityStatus = normalizeIdentityStatus(
    profile?.identity_verification_status,
    hasIdDocuments,
    Boolean(profile?.is_verified),
  )

  return {
    id: user.id,
    email: profile?.email || user.email || metadata.email || null,
    firstName: profile?.first_name || metadata.first_name || '',
    lastName: profile?.last_name || metadata.last_name || '',
    phone: profile?.phone || metadata.phone || user.phone || '',
    avatar: profile?.avatar_url || metadata.avatar_url || null,
    role: profile?.role || metadata.role || 'tenant',
    verified: Boolean(profile?.is_verified || user.email_confirmed_at || user.phone_confirmed_at),
    hasIdDocuments,
    identityStatus,
    identityRejectionReason: identityStatus === 'rejected' ? profile?.identity_rejection_reason || null : null,
    createdAt: profile?.created_at || user.created_at,
  }
}

function normalizeIdentityStatus(value: unknown, hasDocuments: boolean, verified: boolean) {
  if (['missing', 'pending', 'verified', 'rejected'].includes(String(value))) {
    return String(value)
  }
  if (!hasDocuments) return 'missing'
  return verified ? 'verified' : 'pending'
}

function isIdentityStatusSchemaMissing(error: any) {
  const message = String(error?.message || '')
  return error?.code === 'PGRST204' && (
    message.includes('identity_verification_status') ||
    message.includes('identity_rejection_reason')
  )
}
