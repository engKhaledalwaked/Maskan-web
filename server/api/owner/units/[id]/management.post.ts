import { getSupabaseClient } from '../../../../utils/supabase'
import { getCurrentUser } from '../../../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const unitId = getRouterParam(event, 'id')
  const body = await readBody(event)
  if (!unitId || typeof body?.enabled !== 'boolean') {
    return validationErrorResponse({ enabled: ['حالة إدارة الشقة مطلوبة'] })
  }

  const { data, error } = await supabase.rpc('set_unit_management', {
    p_unit_id: unitId,
    p_enabled: body.enabled,
  })

  if (error) {
    if (error.message?.includes('managed_unit_selection_locked')) {
      return errorResponse(
        'MANAGEMENT_SELECTION_LOCKED',
        'تم اعتماد الشقق المشمولة بالخطة ولا يمكن تغيير الاختيار',
      )
    }
    if (error.message?.includes('managed_unit_limit_reached')) {
      return errorResponse(
        'MANAGED_UNIT_LIMIT_REACHED',
        'وصلت إلى الحد الأقصى للشقق المُدارة في خطتك. أزل شقة أو قم بترقية الاشتراك.',
      )
    }
    if (error.code === '42501') {
      return errorResponse('FORBIDDEN', 'لا تملك صلاحية إدارة هذه الشقة')
    }
    return errorResponse('MANAGEMENT_UPDATE_FAILED', 'تعذر تحديث إدارة الشقة')
  }

  return successResponse(data, body.enabled ? 'تمت إضافة الشقة إلى الإدارة' : 'تمت إزالة الشقة من الإدارة')
})
