import { getSupabaseClient } from '../../utils/supabase'
import { errorResponse, successResponse, unauthorizedResponse, validationErrorResponse } from '../../utils/helpers'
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

  if (Object.keys(errors).length) {
    return validationErrorResponse(errors)
  }

  const profilePatch: Record<string, unknown> = {}
  if (firstName !== undefined) profilePatch.first_name = firstName
  if (lastName !== undefined) profilePatch.last_name = lastName
  if (typeof body.avatar === 'string') profilePatch.avatar_url = body.avatar
  if (preferredLanguage) profilePatch.preferred_language = preferredLanguage
  if (preferredTheme) profilePatch.preferred_theme = preferredTheme

  if (!Object.keys(profilePatch).length) {
    return successResponse({ user: mapUser(user, null) })
  }

  // Phone/email are not selectable by users, so re-read the full row through get_my_profile.
  let profile: any = null
  let { error: profileError } = await supabase.from('profiles').update(profilePatch).eq('id', user.id)
  if (!profileError) ({ data: profile, error: profileError } = await supabase.rpc('get_my_profile').single())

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
    // Manual trust badge granted by staff from the dashboard (same as GET /api/users/me).
    verified: Boolean(profile?.is_verified),
    createdAt: profile?.created_at || user.created_at,
  }
}
