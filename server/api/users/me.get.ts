import { getSupabaseClient } from '../../utils/supabase'
import {
  successResponse,
  unauthorizedResponse,
  errorResponse,
} from '../../utils/helpers'
import { isDatabaseSchemaMissingError } from '../../utils/properties'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return unauthorizedResponse()
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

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
        verified: Boolean(user.email_confirmed_at || user.phone_confirmed_at),
        hasIdDocuments: false,
        identityStatus: 'missing',
        identityRejectionReason: null,
        createdAt: user.created_at,
      },
    })
  }

  const hasIdDocuments = Boolean(profile.id_front_path && profile.id_back_path)
  const identityStatus = normalizeIdentityStatus(
    profile.identity_verification_status,
    hasIdDocuments,
    Boolean(profile.is_verified),
  )

  return successResponse({
    user: {
      id: profile.id,
      email: profile.email || user.email || null,
      firstName: profile.first_name,
      lastName: profile.last_name,
      phone: profile.phone,
      avatar: profile.avatar_url,
      role: profile.role,
      verified: profile.is_verified,
      hasIdDocuments,
      identityStatus,
      identityRejectionReason: identityStatus === 'rejected' ? profile.identity_rejection_reason || null : null,
      createdAt: profile.created_at,
    },
  })
})

function normalizeIdentityStatus(value: unknown, hasDocuments: boolean, verified: boolean) {
  if (['missing', 'pending', 'verified', 'rejected'].includes(String(value))) {
    return String(value)
  }
  if (!hasDocuments) return 'missing'
  return verified ? 'verified' : 'pending'
}
