import { getSupabaseClient } from '../../utils/supabase'
import { successResponse, unauthorizedResponse, errorResponse } from '../../utils/helpers'
import { isDatabaseSchemaMissingError } from '../../utils/properties'
import { isShowcaseClaims } from '../../utils/showcase'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorizedResponse()
  }

  const { data: profile, error: profileError } = await supabase.rpc('get_my_profile').single()

  if (profileError) {
    if (!isDatabaseSchemaMissingError(profileError) && profileError.code !== 'PGRST116') {
      return errorResponse('PROFILE_ERROR', 'فشل في جلب بيانات المستخدم')
    }

    const metadata = user.user_metadata || {}

    return successResponse({
      user: {
        id: user.id,
        email: user.email || metadata.email || null,
        firstName: metadata.first_name || '',
        lastName: metadata.last_name || '',
        phone: metadata.phone || user.phone || '',
        avatar: metadata.avatar_url || null,
        role: metadata.role || 'tenant',
        verified: false,
        createdAt: user.created_at,
      },
    })
  }

  return successResponse({
    user: {
      id: profile.id,
      email: profile.email || user.email || null,
      firstName: profile.first_name,
      lastName: profile.last_name,
      phone: profile.phone,
      avatar: profile.avatar_url,
      role: profile.role,
      // Manual trust badge granted by staff from the dashboard.
      verified: Boolean(profile.is_verified),
      createdAt: profile.created_at,
      showcase: isShowcaseClaims(user),
    },
  })
})
