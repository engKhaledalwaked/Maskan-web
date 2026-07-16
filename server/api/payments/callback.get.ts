import { sendRedirect } from 'h3'
import { getSupabaseServiceClient } from '../../utils/supabase'
import { getPaymentStatus } from '../../utils/myfatoorah'

/**
 * MyFatoorah redirects the user back here after payment. We do a fresh
 * GetPaymentStatus call so we don't trust the URL params, then bounce the
 * user to /owner/billing with a result flag. The webhook (edge function)
 * is still the source of truth for side-effects.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const paymentId = query.paymentId || query.PaymentId
  const invoiceId = query.Id || query.InvoiceId

  let resultFlag = 'pending'

  if (paymentId || invoiceId) {
    try {
      const status = await getPaymentStatus((invoiceId || paymentId) as string)
      if (status?.IsSuccess) {
        const invoiceStatus = (status.Data?.InvoiceStatus || '').toLowerCase()
        if (invoiceStatus === 'paid') resultFlag = 'success'
        else if (invoiceStatus === 'failed') resultFlag = 'failed'
        else if (invoiceStatus === 'cancelled' || invoiceStatus === 'expired') resultFlag = 'cancelled'

        // Best-effort sync: if the webhook hasn't fired yet, at least flip the
        // payments row so the billing page reflects reality.
        if (resultFlag === 'success' && status.Data?.InvoiceId) {
          const admin = getSupabaseServiceClient()
          const invoiceIdText = String(status.Data.InvoiceId)
          const { data: payment } = await admin
            .from('payments')
            .select('id, user_id, purpose, gateway_metadata')
            .eq('gateway_invoice_id', invoiceIdText)
            .maybeSingle()

          await admin
            .from('payments')
            .update({ status: 'succeeded', paid_at: new Date().toISOString() })
            .eq('gateway_invoice_id', invoiceIdText)
            .eq('status', 'pending')

          // The verified callback can safely activate a subscription if the
          // webhook is delayed. The webhook remains idempotent and may upsert
          // the same state again later.
          if (payment?.purpose === 'subscription') {
            const udf = String(payment.gateway_metadata?.userDefinedField || '')
            const [, tierCode, hostId] = udf.split(':')
            if (tierCode && hostId === payment.user_id) {
              const { data: tier } = await admin
                .from('subscription_tiers')
                .select('code')
                .eq('code', tierCode)
                .eq('is_active', true)
                .maybeSingle()

              if (tier) {
                const periodEnd = new Date()
                periodEnd.setMonth(periodEnd.getMonth() + 1)
                await admin.from('subscriptions').upsert({
                  host_id: hostId,
                  tier_code: tier.code,
                  status: 'active',
                  gateway_provider: 'myfatoorah',
                  gateway_subscription_id: invoiceIdText,
                  current_period_start: new Date().toISOString(),
                  current_period_end: periodEnd.toISOString(),
                  cancel_at_period_end: false,
                  cancelled_at: null,
                }, { onConflict: 'host_id' })
              }
            }
          }
        }
      }
    } catch {
      // ignore — webhook will recover
    }
  }

  return sendRedirect(event, `/owner/billing?status=${resultFlag}`, 302)
})
