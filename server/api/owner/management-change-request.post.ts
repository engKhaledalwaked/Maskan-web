import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { getOwnerManagementEntitlements } from '../../utils/owner-subscription'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = await readBody<{ unitIds?: unknown; reason?: unknown }>(event)
  if (!Array.isArray(body?.unitIds) || body.unitIds.some((id) => typeof id !== 'string')) {
    return errorResponse('INVALID_UNIT_SELECTION', 'اختيار الشقق غير صالح')
  }
  const reason = typeof body?.reason === 'string' ? body.reason.trim() : ''
  if (reason.length < 10 || reason.length > 2000) {
    return errorResponse('INVALID_CHANGE_REASON', 'اكتب سبب التغيير بوضوح، من 10 إلى 2000 حرف')
  }

  const unitIds = [...new Set(body.unitIds as string[])]
  // External (off-Maskan) properties use plan slots too; staff approval would otherwise fail.
  const { unitSelectionLimit } = await getOwnerManagementEntitlements(supabase, user.id)
  if (unitSelectionLimit !== -1 && unitIds.length > unitSelectionLimit) {
    return errorResponse('MANAGED_UNIT_LIMIT_REACHED', 'تجاوزت عدد الشقق المسموح به ضمن خطتك')
  }
  const { data, error } = await supabase.rpc('submit_managed_unit_change_request', {
    p_requested_unit_ids: unitIds,
    p_reason: reason,
  })

  if (error) {
    if (error.message.includes('initial_selection_not_finalized')) {
      return errorResponse('INITIAL_SELECTION_REQUIRED', 'يجب اعتماد اختيار الشقق الأول قبل طلب تغييره')
    }
    if (error.message.includes('active_change_request_exists') || error.code === '23505') {
      return errorResponse('ACTIVE_CHANGE_REQUEST_EXISTS', 'لديك طلب تغيير قيد المراجعة بالفعل')
    }
    if (error.message.includes('selection_unchanged')) {
      return errorResponse('SELECTION_UNCHANGED', 'اختر شققاً مختلفة عن الاختيار الحالي')
    }
    if (error.message.includes('managed_unit_limit_reached')) {
      return errorResponse('MANAGED_UNIT_LIMIT_REACHED', 'تجاوزت عدد الشقق المسموح به ضمن خطتك')
    }
    if (error.message.includes('managed_unit_selection_required')) {
      return errorResponse('MANAGEMENT_SELECTION_REQUIRED', 'اختر شقة واحدة على الأقل')
    }
    if (error.code === '42501') {
      return errorResponse('FORBIDDEN_UNIT_SELECTION', 'يتضمن الطلب شقة لا تملكها')
    }
    return errorResponse('CHANGE_REQUEST_FAILED', 'تعذر إرسال طلب التغيير')
  }

  return successResponse(data, 'تم إرسال طلب تغيير شقق الخطة إلى خدمة العملاء')
})
