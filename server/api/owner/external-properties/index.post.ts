import { requireHost } from '../../../utils/auth'
import { getSupabaseServiceClient } from '../../../utils/supabase'
import {
  errorResponse,
  isJordanMobile,
  normalizeJordanPhone,
  successResponse,
  validationErrorResponse,
} from '../../../utils/helpers'
import {
  EXTERNAL_PROPERTY_COLUMNS,
  canRequestTenantConfirmation,
  displayName,
  mapExternalPropertyForOwner,
  publishExternalPropertyAsListing,
  requestTenantConfirmation,
} from '../../../utils/external-properties'
import { isRentPeriod } from '../../../../shared/rentSchedule'
import { parsePositiveLocalizedNumber, toLatinDigits } from '../../../../shared/numericInput'
import { LISTING_CATEGORIES } from '../../../utils/listings'

/**
 * Adds an off-Maskan property to the owner's management plan (uses one plan
 * slot). A tenant phone of a registered tenant triggers a confirmation request;
 * an unrented property can also be published as a listing straight away.
 */
export default defineEventHandler(async (event) => {
  const access = await requireHost(event)
  if ('response' in access) return access.response
  const { supabase, user } = access
  const body = await readBody(event)

  const errors: Record<string, string[]> = {}
  const title = String(body.title || '').trim()
  const city = String(body.city || '').trim()
  const addressText = String(body.addressText || '').trim()
  const category = LISTING_CATEGORIES.includes(body.category) ? body.category : 'residential'
  const rentAmount =
    body.rentAmount === undefined || body.rentAmount === null || body.rentAmount === ''
      ? null
      : parsePositiveLocalizedNumber(body.rentAmount)
  const rentPeriod = body.rentPeriod ? String(body.rentPeriod) : null
  const rentStartDate = body.rentStartDate ? String(body.rentStartDate) : null
  const rawPhone = toLatinDigits(body.tenantPhone || '').trim()
  const tenantPhone = rawPhone ? normalizeJordanPhone(rawPhone) : null
  const photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl.trim() : ''
  const publishAsListing = body.publishAsListing === true

  if (title.length < 2 || title.length > 100) errors.title = ['اسم العقار مطلوب (2 إلى 100 حرف)']
  if (!city && !addressText) errors.city = ['حدد مدينة العقار أو عنوانه']
  if (addressText.length > 300) errors.addressText = ['العنوان طويل جداً']
  if (body.rentAmount !== undefined && body.rentAmount !== null && body.rentAmount !== '' && rentAmount === null) {
    errors.rentAmount = ['قيمة الإيجار غير صالحة']
  }
  if (rentPeriod !== null && !isRentPeriod(rentPeriod)) errors.rentPeriod = ['نوع الإيجار غير صالح']
  if (rentAmount !== null && rentPeriod === null) errors.rentPeriod = ['اختر هل الإيجار يومي أو أسبوعي أو شهري']
  if (rentStartDate !== null && !/^\d{4}-\d{2}-\d{2}$/.test(rentStartDate)) {
    errors.rentStartDate = ['تاريخ بداية الإيجار غير صالح']
  }
  if (tenantPhone !== null && !isJordanMobile(tenantPhone)) errors.tenantPhone = ['رقم هاتف المستأجر غير صالح']
  if (publishAsListing && tenantPhone) {
    errors.publishAsListing = ['لا يمكن نشر عقار مؤجَّر كإعلان']
  }
  // Only images the owner uploaded to their own folder.
  const config = useRuntimeConfig()
  const ownPhotoPrefix = `${config.supabaseUrl}/storage/v1/object/public/property-images/${user.id}/`
  if (photoUrl && !photoUrl.startsWith(ownPhotoPrefix)) errors.photoUrl = ['صورة العقار غير صالحة']
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const admin = getSupabaseServiceClient()
  if (tenantPhone && !(await canRequestTenantConfirmation(admin, user.id))) {
    return errorResponse('CONFIRMATION_LIMIT_REACHED', 'وصلت إلى الحد اليومي لطلبات تأكيد المستأجرين. حاول غداً')
  }

  const { data: propertyId, error: addError } = await supabase.rpc('add_external_managed_property', {
    p_title: title,
    p_category: category,
    p_city: city || null,
    p_address_text: addressText || null,
    p_photo_url: photoUrl || null,
    p_rent_amount: rentAmount,
    p_rent_period: rentPeriod,
    p_rent_start_date: rentStartDate,
    p_tenant_phone: tenantPhone,
  })
  if (addError) {
    if (addError.message === 'managed_unit_limit_reached') {
      return errorResponse('MANAGED_UNIT_LIMIT_REACHED', 'وصلت إلى حد العقارات في خطتك. رقِّ الخطة لإضافة المزيد')
    }
    return errorResponse('EXTERNAL_PROPERTY_CREATE_FAILED', 'تعذر إضافة العقار')
  }

  const [{ data: row }, { data: owner }] = await Promise.all([
    admin.from('managed_external_properties').select(EXTERNAL_PROPERTY_COLUMNS).eq('id', propertyId).single(),
    admin.from('profiles').select('first_name, last_name, phone').eq('id', user.id).single(),
  ])

  if (!row) return errorResponse('EXTERNAL_PROPERTY_CREATE_FAILED', 'تعذر إضافة العقار')

  if (tenantPhone) {
    await requestTenantConfirmation(admin, row, displayName(owner) || 'مالك العقار')
  }

  let listing: { published: boolean; buildingId?: string; expiresAt?: string; error?: string } | null = null
  if (publishAsListing) {
    const result = await publishExternalPropertyAsListing(supabase, admin, row, owner?.phone || '')
    listing = result.ok
      ? { published: true, buildingId: result.buildingId, expiresAt: result.expiresAt }
      : { published: false, error: result.message }
  }

  const { data: saved } = await admin
    .from('managed_external_properties')
    .select(EXTERNAL_PROPERTY_COLUMNS)
    .eq('id', propertyId)
    .single()

  return successResponse({ property: mapExternalPropertyForOwner(saved), listing }, 'تمت إضافة العقار إلى خطتك')
})
