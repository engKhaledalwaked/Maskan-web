import { getSupabaseRefreshClient } from '../../utils/supabase'
import { successResponse } from '../../utils/helpers'

/** Ends this device's session only; the user's other devices stay signed in. */
export default defineEventHandler(async (event) => {
  const token = getHeader(event, 'authorization')?.replace('Bearer ', '')
  if (token) {
    // The client clears its cookies either way, so a failure here never blocks logout.
    await getSupabaseRefreshClient()
      .auth.admin.signOut(token, 'local')
      .catch(() => {})
  }

  return successResponse(null, 'تم تسجيل الخروج بنجاح')
})
