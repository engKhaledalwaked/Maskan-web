import { getSupabaseClient } from '../../utils/supabase'
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  const errors: Record<string, string[]> = {}

  if (!body.phone) {
    errors.phone = ['رقم الهاتف مطلوب']
  }

  if (!body.password || body.password.length < 8) {
    errors.password = ['كلمة المرور يجب أن تكون 8 أحرف على الأقل']
  }

  if (!body.firstName) {
    errors.firstName = ['الاسم الأول مطلوب']
  }

  if (!body.lastName) {
    errors.lastName = ['الاسم الأخير مطلوب']
  }

  if (Object.keys(errors).length > 0) {
    return validationErrorResponse(errors)
  }

  const supabase = getSupabaseClient(event)

  const { data, error } = await supabase.auth.signUp({
    phone: normalizeJordanPhone(String(body.phone)),
    password: body.password,
    options: {
      data: {
        first_name: body.firstName,
        last_name: body.lastName,
        role: body.role || 'tenant',
        phone: body.phone,
        email: body.email || null,
        primary_interest: body.interests || [],
      },
    },
  })

  if (error) {
    return errorResponse('REGISTRATION_FAILED', error.message)
  }

  return successResponse({
    session: data.session,
    user: data.user,
  }, 'تم إنشاء الحساب بنجاح')
})

function normalizeJordanPhone(phone: string) {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('962')) return `+${cleaned}`
  if (cleaned.startsWith('0')) return `+962${cleaned.slice(1)}`
  return `+962${cleaned}`
}
