import { getSupabaseClient } from '../../utils/supabase'
import { successResponse } from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)

  const { error } = await supabase.auth.signOut()

  if (error) {
    return successResponse(null, 'تم تسجيل الخروج')
  }

  return successResponse(null, 'تم تسجيل الخروج بنجاح')
})
