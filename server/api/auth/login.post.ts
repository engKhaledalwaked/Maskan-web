import { getSupabaseRefreshClient } from '../../utils/supabase'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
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
    return errorResponse('AUTH_FAILED', 'البريد الإلكتروني أو كلمة المرور غير صحيحة')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single()

  if (profile?.role === 'host') {
    await supabase.auth.signOut()
    return errorResponse('WRONG_PORTAL', 'هذا الحساب مخصص لأصحاب العقارات. الرجاء الدخول من صفحة المالك.')
  }

  return successResponse({
    session: data.session,
    user: data.user,
  })
})

function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}
