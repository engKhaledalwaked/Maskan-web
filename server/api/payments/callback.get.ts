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
          await admin
            .from('payments')
            .update({ status: 'succeeded', paid_at: new Date().toISOString() })
            .eq('gateway_invoice_id', String(status.Data.InvoiceId))
            .eq('status', 'pending')
        }
      }
    } catch {
      // ignore — webhook will recover
    }
  }

  return sendRedirect(event, `/owner/billing?status=${resultFlag}`, 302)
})
