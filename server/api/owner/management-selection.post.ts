import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = await readBody<{ unitIds?: unknown }>(event)
  if (!Array.isArray(body?.unitIds) || body.unitIds.some((id) => typeof id !== 'string')) {
    return errorResponse('INVALID_UNIT_SELECTION', 'اختيار الشقق غير صالح')
  }

  const unitIds = [...new Set(body.unitIds as string[])]
  const { data, error } = await supabase.rpc('replace_managed_units', {
    p_unit_ids: unitIds,
  })

  if (error) {
    if (error.message.includes('managed_unit_limit_reached')) {
      return errorResponse('MANAGED_UNIT_LIMIT_REACHED', 'تجاوزت عدد الشقق المسموح به ضمن خطتك')
    }
    if (error.message.includes('managed_unit_selection_locked')) {
      return errorResponse('MANAGEMENT_SELECTION_LOCKED', 'تم اعتماد شقق الخطة سابقاً ولا يمكن تغييرها')
    }
    if (error.message.includes('managed_unit_selection_required')) {
      return errorResponse('MANAGEMENT_SELECTION_REQUIRED', 'اختر شقة واحدة على الأقل قبل اعتماد الخطة')
    }
    if (error.code === '42501') {
      return errorResponse('FORBIDDEN_UNIT_SELECTION', 'لا يمكنك إدارة شقة لا تملكها')
    }
    if (error.code === 'PGRST202' || error.message.includes('replace_managed_units')) {
      return errorResponse(
        'MANAGEMENT_MIGRATION_REQUIRED',
        'نظام حفظ إدارة الخطة غير مفعّل في قاعدة البيانات بعد. يجب تطبيق ترحيلات Supabase.',
      )
    }
    return errorResponse('MANAGEMENT_SELECTION_FAILED', 'تعذر حفظ اختيار الشقق')
  }

  return successResponse(data)
})
