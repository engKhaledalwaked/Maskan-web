import { getSupabaseRefreshClient } from '../../utils/supabase'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
  normalizeJordanPhone,
} from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const errors: Record<string, string[]> = {}

  if (!body.email && !body.phone) {
    errors.identifier = ['البريد الإلكتروني أو رقم الهاتف مطلوب']
  }

  if (!body.password) {
    errors.password = ['كلمة المرور مطلوبة']
  }

  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors)
  }

  const supabase = getSupabaseRefreshClient()

  const loginPayload = body.email
    ? { email: body.email, password: body.password }
    : { phone: normalizeJordanPhone(String(body.phone)), password: body.password }

  const { data, error } = await supabase.auth.signInWithPassword(loginPayload)

  if (error) {
    return errorResponse('AUTH_FAILED', 'بيانات الدخول غير صحيحة')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single()

  if (profileError || profile?.role !== 'host') {
    await supabase.auth.signOut()
    return errorResponse('WRONG_PORTAL', 'هذا الدخول مخصص لأصحاب العقارات فقط')
  }

  return successResponse({
    session: data.session,
    user: data.user,
  })
})
