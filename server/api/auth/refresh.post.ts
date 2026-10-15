import { isAuthApiError } from '@supabase/supabase-js'
import { getSupabaseRefreshClient } from '../../utils/supabase'
import { successResponse, errorResponse } from '../../utils/helpers'
import { decodeJwtPayload } from '../../utils/showcase'
import { renewShowcaseSession } from '../../utils/showcase-session'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const refreshToken = body?.refresh_token

  if (!refreshToken || typeof refreshToken !== 'string') {
    return errorResponse('NO_REFRESH_TOKEN', 'رمز التحديث مفقود')
  }

  const supabase = getSupabaseRefreshClient()
  const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken })

  // Only Supabase rejecting the token ends the session. Network errors and
  // outages are temporary and must never sign the user out.
  if (error && !(isAuthApiError(error) && error.status < 500)) {
    setResponseStatus(event, 503)
    return errorResponse('REFRESH_UNAVAILABLE', 'تعذر تحديث الجلسة مؤقتاً')
  }

  if (error || !data.session?.access_token) {
    // Showcase accounts stay signed in even if a visitor revoked all their sessions.
    const renewed = await renewShowcaseSession(decodeJwtPayload(body?.access_token))
    if (renewed) return successResponse({ session: renewed, user: renewed.user })
    return errorResponse('SESSION_EXPIRED', 'انتهت الجلسة، الرجاء تسجيل الدخول مجدداً')
  }

  return successResponse({
    session: data.session,
    user: data.user,
  })
})
