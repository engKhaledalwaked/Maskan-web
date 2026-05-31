import { getSupabaseRefreshClient } from '../../utils/supabase'
import { successResponse, errorResponse } from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const refreshToken = body?.refresh_token

  if (!refreshToken || typeof refreshToken !== 'string') {
    return errorResponse('NO_REFRESH_TOKEN', 'رمز التحديث مفقود')
  }

  const supabase = getSupabaseRefreshClient()
  const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken })

  if (error || !data.session?.access_token) {
    return errorResponse('REFRESH_FAILED', 'انتهت الجلسة، الرجاء تسجيل الدخول مجدداً')
  }

  return successResponse({
    session: data.session,
    user: data.user,
  })
})
