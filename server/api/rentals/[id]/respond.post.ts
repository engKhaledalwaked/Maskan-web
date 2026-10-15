import { getSupabaseClient, getSupabaseServiceClient } from '../../../utils/supabase'
import { getCurrentUser } from '../../../utils/auth'
import { errorResponse, notFoundResponse, successResponse, unauthorizedResponse } from '../../../utils/helpers'
import { displayName } from '../../../utils/external-properties'

/**
 * The invited tenant accepts or declines a rental confirmation request.
 * Only the invited tenant can link the property to their account.
 */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(getSupabaseClient(event))
  if (!user) return unauthorizedResponse()

  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')
  const body = await readBody(event)
  if (typeof body?.accept !== 'boolean') return errorResponse('VALIDATION_ERROR', 'الرد مطلوب')

  const admin = getSupabaseServiceClient()
  const changes = body.accept
    ? { tenant_status: 'confirmed', tenant_id: user.id }
    : { tenant_status: 'declined', invited_tenant_id: null }
  const { data: updated, error } = await admin
    .from('managed_external_properties')
    .update(changes)
    .eq('id', id)
    .eq('invited_tenant_id', user.id)
    .eq('tenant_status', 'pending')
    .select('id, host_id, title')
    .maybeSingle()
  if (error) return errorResponse('RESPONSE_FAILED', 'تعذر حفظ الرد')
  if (!updated) return errorResponse('REQUEST_NOT_FOUND', 'هذا الطلب لم يعد متاحاً')

  const { data: tenant } = await admin.from('profiles').select('first_name, last_name').eq('id', user.id).single()
  const tenantName = displayName(tenant) || 'المستأجر'
  await admin.rpc('create_notification', {
    p_user_id: updated.host_id,
    p_type: 'system',
    p_title_ar: body.accept ? 'تم تأكيد الاستئجار' : 'رفض المستأجر الطلب',
    p_title_en: body.accept ? 'Rental confirmed' : 'Tenant declined',
    p_body_ar: body.accept
      ? `${tenantName} أكّد أنه مستأجر «${updated.title}».`
      : `لم يؤكد صاحب الرقم استئجار «${updated.title}».`,
    p_body_en: body.accept
      ? `${tenantName} confirmed renting “${updated.title}”.`
      : `The phone owner did not confirm renting “${updated.title}”.`,
    p_link_url: '/owner/manage',
    p_related_id: updated.id,
  })

  return successResponse(
    { id: updated.id, status: body.accept ? 'confirmed' : 'declined' },
    body.accept ? 'تمت إضافة العقار إلى حسابك' : 'تم رفض الطلب',
  )
})
