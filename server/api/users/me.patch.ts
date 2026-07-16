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

  if (!Object.keys(profilePatch).length) {
    return successResponse({ user: mapUser(user, null) })
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .update(profilePatch)
    .eq('id', user.id)
    .select('*')
    .single()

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

  return {
    id: user.id,
    email: profile?.email || user.email || metadata.email || null,
    firstName: profile?.first_name || metadata.first_name || '',
    lastName: profile?.last_name || metadata.last_name || '',
    phone: profile?.phone || metadata.phone || user.phone || '',
    avatar: profile?.avatar_url || metadata.avatar_url || null,
    role: profile?.role || metadata.role || 'tenant',
    verified: Boolean(profile?.is_verified || user.email_confirmed_at || user.phone_confirmed_at),
    hasIdDocuments: Boolean(profile?.id_front_path && profile?.id_back_path),
    createdAt: profile?.created_at || user.created_at,
  }
}
