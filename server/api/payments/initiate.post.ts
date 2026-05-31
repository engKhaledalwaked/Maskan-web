import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { createMyFatoorahInvoice } from '../../utils/myfatoorah'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  validationErrorResponse,
} from '../../utils/helpers'

interface Body {
  purpose?: 'subscription' | 'boost'
  // For subscription
  tierCode?: string
  // For boost
  buildingId?: string
  packageId?: string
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
  if (body.purpose === 'boost' && (!body.buildingId || !body.packageId)) {
    errors.buildingId = ['العقار وحزمة الإعلان مطلوبان']
  }
  if (Object.keys(errors).length) return validationErrorResponse(errors)

  let amount = 0
  let itemName = ''
  let userDefinedField = ''
  let relatedId: string | null = null

  if (body.purpose === 'subscription') {
    const { data: tier, error: tierErr } = await supabase
      .from('subscription_tiers')
      .select('code, name_ar, monthly_price_jod, is_active')
      .eq('code', body.tierCode!)
      .maybeSingle()
    if (tierErr || !tier || !tier.is_active) {
      return errorResponse('TIER_NOT_FOUND', 'الخطة غير متاحة')
    }
    amount = Number(tier.monthly_price_jod)
    if (amount <= 0) {
      return errorResponse('FREE_TIER', 'الخطة المجانية لا تتطلب الدفع')
    }
    itemName = `Maskan Subscription — ${tier.name_ar}`
    userDefinedField = `subscription:${tier.code}:${user.id}`
  } else {
    // boost
    const { data: pkg, error: pkgErr } = await supabase
      .from('boost_packages')
      .select('id, duration_days, price_jod, name_ar, is_active')
      .eq('id', body.packageId!)
      .maybeSingle()
    if (pkgErr || !pkg || !pkg.is_active) {
      return errorResponse('PACKAGE_NOT_FOUND', 'حزمة الإعلان غير متاحة')
    }

    // Confirm the user owns the building
    const { data: building, error: buildErr } = await supabase
      .from('buildings')
      .select('id, host_id, name_ar')
      .eq('id', body.buildingId!)
      .maybeSingle()
    if (buildErr || !building || building.host_id !== user.id) {
      return errorResponse('FORBIDDEN', 'لا تملك هذا العقار')
    }

    amount = Number(pkg.price_jod)
    itemName = `Maskan Boost — ${pkg.name_ar} — ${building.name_ar}`
    userDefinedField = `boost:${pkg.duration_days}:${building.id}:${user.id}`
    relatedId = building.id
  }

  // Get profile for customer details
  const { data: profile } = await supabase
    .from('profiles')
    .select('first_name, last_name, email, phone')
    .eq('id', user.id)
    .maybeSingle()

  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Maskan User'
  const phoneE164 = profile?.phone || (user as any).phone || ''

  const config = useRuntimeConfig()
  const publicSiteUrl = (config.public.siteUrl as string) || 'http://localhost:3000'
  const callbackUrl = `${publicSiteUrl}/api/payments/callback`
  const webhookUrl = `${(config as any).supabaseUrl}/functions/v1/payment-webhook`

  const invoice = await createMyFatoorahInvoice({
    amount,
    customerName: fullName,
    customerEmail: profile?.email || (user as any).email || null,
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
      gateway_metadata: { userDefinedField, itemName },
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
