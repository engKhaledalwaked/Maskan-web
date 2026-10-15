import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { createMyFatoorahInvoice } from '../../utils/myfatoorah'
import { createCliqPaymentRequest } from '../../utils/cliq'
import { listingStatus } from '../../utils/listings'
import {
  errorResponse,
  forbiddenResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'
import {
  buildSubscriptionPaymentMetadata,
  validateAndCalculateSubscriptionPrice,
} from '../../../shared/subscriptionPricing'
import {
  type BoostLevel,
  buildBoostPaymentMetadata,
  calculateBoostPrice,
  getEffectiveBoostLevel,
  isBoostLevel,
} from '../../../shared/boostPricing'

interface Body {
  purpose?: 'subscription' | 'boost'
  // For subscription
  tierCode?: string
  extraUnits?: number
  // For boost
  buildingId?: string
  packageId?: string
  boostLevel?: BoostLevel
}

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = (await readBody(event)) as Body
  const errors: Record<string, string[]> = {}
  if (!body.purpose || !['subscription', 'boost'].includes(body.purpose)) {
    errors.purpose = ['الغرض غير صالح']
  }
  if (body.purpose === 'subscription' && !body.tierCode) {
    errors.tierCode = ['الخطة مطلوبة']
  }
  if (body.purpose === 'boost') {
    if (!body.buildingId || !body.packageId) {
      errors.buildingId = ['العقار وحزمة الإعلان مطلوبان']
    }
    if (!isBoostLevel(body.boostLevel)) {
      errors.boostLevel = ['نوع التمييز غير صالح']
    }
  }
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  const { data: profile, error: profileErr } = await supabase
    .rpc('get_my_profile')
    .maybeSingle<{
      first_name: string
      last_name: string
      email: string | null
      phone: string | null
      role: string
      is_active: boolean
    }>()
  if (profileErr || !profile) {
    return errorResponse('PROFILE_NOT_FOUND', 'تعذّر التحقق من حساب صاحب العقار')
  }
  if (profile.role !== 'host' || !profile.is_active) {
    return forbiddenResponse()
  }

  let amount = 0
  let itemName = ''
  let userDefinedField = ''
  let relatedId: string | null = null
  let boostPaymentDetails: Record<string, unknown> | null = null

  if (body.purpose === 'subscription') {
    const { data: tier, error: tierErr } = await supabase
      .from('subscription_tiers')
      .select('*')
      .eq('code', body.tierCode!)
      .maybeSingle()
    if (tierErr || !tier || !tier.is_active) {
      return errorResponse('TIER_NOT_FOUND', 'الخطة غير متاحة')
    }

    const calculation = validateAndCalculateSubscriptionPrice(tier, body.extraUnits)
    if (!calculation.ok) {
      if (calculation.code === 'INVALID_EXTRA_UNITS') {
        return validationErrorResponse({ extraUnits: ['عدد الشقق الإضافية يجب أن يكون عدداً صحيحاً موجباً أو صفراً'] })
      }
      if (calculation.code === 'EXTRA_UNITS_LIMIT_REACHED') {
        return validationErrorResponse({ extraUnits: ['تجاوزت الحد الأقصى للشقق الإضافية ضمن هذه الخطة'] })
      }
      return errorResponse('TIER_PRICING_INVALID', 'إعدادات تسعير الخطة غير صالحة')
    }

    const { count: managedUnitsCount, error: managedUnitsErr } = await supabase
      .from('managed_units')
      .select('id', { count: 'exact', head: true })
      .eq('host_id', user.id)
    if (managedUnitsErr) {
      return errorResponse('MANAGED_UNITS_FETCH_FAILED', 'تعذّر التحقق من عدد الشقق المُدارة')
    }
    // External (off-Maskan) properties use plan slots too.
    const { count: externalCount } = await supabase
      .from('managed_external_properties')
      .select('id', { count: 'exact', head: true })
      .eq('host_id', user.id)
    const usedSlots = (managedUnitsCount || 0) + (externalCount || 0)
    if (usedSlots > calculation.value.managedUnitsLimit) {
      return errorResponse(
        'MANAGED_UNIT_LIMIT_TOO_LOW',
        `الخطة المختارة تستوعب ${calculation.value.managedUnitsLimit} شقة، بينما تدير حالياً ${usedSlots}`,
      )
    }

    amount = calculation.value.totalMonthlyPriceJod
    if (amount <= 0) {
      return errorResponse('FREE_TIER', 'الخطة المجانية لا تتطلب الدفع')
    }
    itemName = `Maskan Subscription — ${tier.name_ar} — ${calculation.value.managedUnitsLimit} units`
    userDefinedField = buildSubscriptionPaymentMetadata(tier.code, calculation.value.extraUnits, user.id)
  } else {
    // boost
    const { data: pkg, error: pkgErr } = await supabase
      .from('boost_packages')
      .select('id, duration_days, name_ar, is_active')
      .eq('id', body.packageId!)
      .maybeSingle()
    if (pkgErr || !pkg || !pkg.is_active) {
      return errorResponse('PACKAGE_NOT_FOUND', 'حزمة الإعلان غير متاحة')
    }

    // Confirm the user owns the building
    const { data: building, error: buildErr } = await supabase
      .from('buildings')
      .select('id, host_id, name_ar, is_active, listing_expires_at, boost_level, boost_expires_at')
      .eq('id', body.buildingId!)
      .maybeSingle()
    if (buildErr || !building || building.host_id !== user.id) {
      return errorResponse('FORBIDDEN', 'لا تملك هذا العقار')
    }
    if (!building.is_active) {
      return errorResponse('BUILDING_INACTIVE', 'لا يمكن تمييز عقار غير نشط')
    }
    if (listingStatus(building) !== 'published') {
      return errorResponse('LISTING_NOT_PUBLISHED', 'أعد نشر الإعلان أولاً قبل تمييزه')
    }

    const currentBoostLevel = getEffectiveBoostLevel(building.boost_level, building.boost_expires_at)
    if (currentBoostLevel === 'pro' && body.boostLevel === 'basic') {
      return errorResponse(
        'ACTIVE_PRO_BOOST',
        'العقار مميز حالياً بخطة برو، ولا يمكن استبدالها بالتمييز العادي قبل انتهائها',
      )
    }

    const { count: unitCount, error: unitsError } = await supabase
      .from('units')
      .select('id', { count: 'exact', head: true })
      .eq('building_id', building.id)
    if (unitsError) {
      return errorResponse('UNITS_FETCH_FAILED', 'تعذّر حساب عدد شقق العقار')
    }

    const calculation = calculateBoostPrice(unitCount || 0, Number(pkg.duration_days), body.boostLevel)
    if (!calculation.ok) {
      if (calculation.code === 'INVALID_UNIT_COUNT') {
        return errorResponse('BOOST_UNIT_COUNT_INVALID', 'لا يمكن تمييز عقار لا يحتوي على شقق')
      }
      return errorResponse('BOOST_PRICING_INVALID', 'إعدادات تسعير التمييز غير صالحة')
    }

    amount = calculation.value.priceJod
    itemName = `Maskan Boost ${calculation.value.level.toUpperCase()} — ${pkg.name_ar} — ${building.name_ar}`
    userDefinedField = buildBoostPaymentMetadata(
      calculation.value.level,
      calculation.value.durationDays,
      calculation.value.unitCount,
      building.id,
      user.id,
    )
    relatedId = building.id
    boostPaymentDetails = {
      userDefinedField,
      itemName,
      packageId: pkg.id,
      pricingVersion: calculation.value.pricingVersion,
      boostLevel: calculation.value.level,
      durationDays: calculation.value.durationDays,
      unitCount: calculation.value.unitCount,
      bracketCode: calculation.value.bracketCode,
      weeklyBasicPriceJod: calculation.value.weeklyBasicPriceJod,
      basicPriceJod: calculation.value.basicPriceJod,
      proPriceJod: calculation.value.proPriceJod,
      chargedPriceJod: calculation.value.priceJod,
    }
  }

  const registeredName = [profile.first_name, profile.last_name].filter(Boolean).join(' ')
  const fullName = registeredName || 'Maskan User'
  const phoneE164 = profile.phone || (user as any).phone || ''
  const paymentMetadata =
    body.purpose === 'subscription'
      ? {
          userDefinedField,
          itemName,
          tierCode: body.tierCode,
          extraUnits: body.extraUnits ?? 0,
          monthlyPriceJod: amount,
        }
      : { ...boostPaymentDetails, userDefinedField }

  const config = useRuntimeConfig()
  if (config.cliqAlias) {
    // Transfers are matched by sender name, so the account must carry one.
    if (!registeredName) {
      return errorResponse('ACCOUNT_NAME_REQUIRED', 'أضف اسمك الكامل في إعدادات الحساب قبل الدفع عبر CliQ')
    }
    const cliq = await createCliqPaymentRequest({
      userId: user.id,
      purpose: body.purpose!,
      relatedId,
      amount,
      metadata: paymentMetadata,
      payerName: registeredName,
    })
    if (cliq.error || !cliq.data) return errorResponse('PAYMENT_RECORD_FAILED', cliq.error || 'تعذّر إنشاء طلب الدفع')
    return successResponse(cliq.data)
  }

  const publicSiteUrl = (config.public.siteUrl as string) || 'http://localhost:3000'
  const callbackUrl = `${publicSiteUrl}/api/payments/callback`
  const webhookUrl = `${(config as any).supabaseUrl}/functions/v1/payment-webhook`

  const invoice = await createMyFatoorahInvoice({
    amount,
    customerName: fullName,
    customerEmail: profile.email || (user as any).email || null,
    customerPhone: phoneE164,
    invoiceItems: [{ ItemName: itemName, Quantity: 1, UnitPrice: amount }],
    callbackUrl,
    userDefinedField,
    webhookUrl,
  })

  if (!invoice.isSuccess || !invoice.invoiceId || !invoice.paymentUrl) {
    return errorResponse('GATEWAY_FAILED', invoice.error || 'تعذّر إنشاء عملية الدفع')
  }

  // Record the pending payment
  const admin = getSupabaseServiceClient()
  const { data: payment, error: paymentErr } = await admin
    .from('payments')
    .insert({
      user_id: user.id,
      purpose: body.purpose,
      related_id: relatedId,
      amount,
      currency: 'JOD',
      status: 'pending',
      gateway_provider: 'myfatoorah',
      gateway_invoice_id: String(invoice.invoiceId),
      gateway_metadata: paymentMetadata,
    })
    .select('id')
    .single()

  if (paymentErr) {
    return errorResponse('PAYMENT_RECORD_FAILED', paymentErr.message)
  }

  return successResponse({
    paymentId: payment.id,
    paymentUrl: invoice.paymentUrl,
    invoiceId: invoice.invoiceId,
  })
})
