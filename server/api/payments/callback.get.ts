import { sendRedirect } from 'h3'
import { getSupabaseServiceClient } from '../../utils/supabase'
import { getPaymentStatus } from '../../utils/myfatoorah'
import {
  isSameJodAmount,
  parseSubscriptionPaymentMetadata,
  validateAndCalculateSubscriptionPrice,
} from '../../../shared/subscriptionPricing'
import {
  calculateBoostPrice,
  parseBoostPaymentMetadata,
  parseBoostQuoteSnapshot,
} from '../../../shared/boostPricing'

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
            .select('id, user_id, purpose, related_id, status, amount, gateway_metadata')
            .eq('gateway_provider', 'myfatoorah')
            .eq('gateway_invoice_id', invoiceIdText)
            .maybeSingle()

          const confirmedAmount = status.Data?.InvoiceValue
          if (payment && confirmedAmount !== undefined && confirmedAmount !== null
            && !isSameJodAmount(confirmedAmount, payment.amount)) {
            resultFlag = 'failed'
            console.error('[payments/callback] Confirmed gateway amount does not match the payment record', {
              invoiceId: invoiceIdText,
            })
            return sendRedirect(event, `/owner/billing?status=${resultFlag}`, 302)
          }

          if (payment) {
            const { error: paymentUpdateError } = await admin
              .from('payments')
              .update({ status: 'succeeded', paid_at: new Date().toISOString() })
              .eq('id', payment.id)
              .eq('status', 'pending')
            if (paymentUpdateError) {
              console.error('[payments/callback] Could not synchronize the verified payment status', {
                invoiceId: invoiceIdText,
                code: paymentUpdateError.code,
                message: paymentUpdateError.message,
              })
            }
          }

          // The verified callback can safely activate a subscription if the
          // webhook is delayed. The webhook remains idempotent and may upsert
          // the same state again later.
          if (payment?.purpose === 'subscription') {
            const udf = String(
              status.Data?.UserDefinedField
                ?? payment.gateway_metadata?.UserDefinedField
                ?? payment.gateway_metadata?.userDefinedField
                ?? '',
            )
            const metadata = parseSubscriptionPaymentMetadata(udf)
            if (metadata && metadata.hostId === payment.user_id) {
              const { data: tier } = await admin
                .from('subscription_tiers')
                .select('*')
                .eq('code', metadata.tierCode)
                .eq('is_active', true)
                .maybeSingle()

              if (tier) {
                const calculation = validateAndCalculateSubscriptionPrice(tier, metadata.extraUnits)
                const paymentAmountIsValid = metadata.legacy
                  || (calculation.ok && isSameJodAmount(payment.amount, calculation.value.totalMonthlyPriceJod))

                if (calculation.ok && paymentAmountIsValid) {
                  const { data: activation, error: activationError } = await admin.rpc(
                    'activate_management_subscription',
                    {
                      p_host_id: metadata.hostId,
                      p_tier_code: tier.code,
                      p_extra_units: metadata.extraUnits,
                      p_gateway_subscription_id: invoiceIdText,
                    },
                  )
                  if (activationError) {
                    // The verified webhook will retry the same idempotent RPC.
                    console.error('[payments/callback] Subscription activation RPC failed; deferring to webhook', {
                      invoiceId: invoiceIdText,
                      code: activationError.code,
                      message: activationError.message,
                    })
                  } else if (activation && !(activation as any).idempotent) {
                    await admin.rpc('create_notification', {
                      p_user_id: metadata.hostId,
                      p_type: 'subscription_renewed',
                      p_title_ar: 'تم تفعيل اشتراكك',
                      p_title_en: 'Subscription activated',
                      p_body_ar: `تم تفعيل خطة ${tier.name_ar} لمدة شهر.`,
                      p_body_en: `Your ${tier.name_en} plan is active for one month.`,
                      p_link_url: '/owner/subscription',
                      p_related_id: payment.id,
                    })
                  }
                } else {
                  console.error('[payments/callback] Subscription metadata or price is invalid', {
                    invoiceId: invoiceIdText,
                  })
                }
              }
            } else if (metadata) {
              console.error('[payments/callback] Subscription owner does not match the payment owner', {
                invoiceId: invoiceIdText,
              })
            } else {
              console.error('[payments/callback] Invalid subscription payment metadata', {
                invoiceId: invoiceIdText,
              })
            }
          } else if (payment?.purpose === 'boost') {
            const udf = String(
              status.Data?.UserDefinedField
                ?? payment.gateway_metadata?.UserDefinedField
                ?? payment.gateway_metadata?.userDefinedField
                ?? '',
            )
            const metadata = parseBoostPaymentMetadata(udf)
            const storedQuote = parseBoostQuoteSnapshot(payment.gateway_metadata)

            if (!metadata
              || metadata.hostId !== payment.user_id
              || metadata.buildingId !== payment.related_id
            ) {
              console.error('[payments/callback] Invalid boost payment metadata or ownership', {
                invoiceId: invoiceIdText,
              })
            } else if (!storedQuote
              || storedQuote.level !== metadata.level
              || storedQuote.durationDays !== metadata.durationDays
              || storedQuote.unitCount !== metadata.unitCount
              || storedQuote.pricingVersion !== metadata.pricingVersion
            ) {
              console.error('[payments/callback] Stored boost quote does not match gateway metadata', {
                invoiceId: invoiceIdText,
              })
            } else {
              const calculation = calculateBoostPrice(
                metadata.unitCount,
                metadata.durationDays,
                metadata.level,
              )
              const [{ data: building }, { data: boostPackage }] = await Promise.all([
                admin
                  .from('buildings')
                  .select('id, host_id')
                  .eq('id', metadata.buildingId)
                  .eq('host_id', metadata.hostId)
                  .maybeSingle(),
                admin
                  .from('boost_packages')
                  .select('id, duration_days')
                  .eq('id', storedQuote.packageId)
                  .maybeSingle(),
              ])

              const priceIsValid = calculation.ok
                && confirmedAmount !== undefined
                && confirmedAmount !== null
                && isSameJodAmount(confirmedAmount, calculation.value.priceJod)
                && isSameJodAmount(payment.amount, calculation.value.priceJod)
                && isSameJodAmount(storedQuote.chargedPriceJod, calculation.value.priceJod)
              const packageIsValid = boostPackage
                && Number(boostPackage.duration_days) === metadata.durationDays

              if (!building || !packageIsValid || !priceIsValid) {
                console.error('[payments/callback] Boost building, package, or price validation failed', {
                  invoiceId: invoiceIdText,
                })
              } else {
                const { error: activationError } = await admin.rpc('activate_building_boost', {
                  p_payment_id: payment.id,
                  p_building_id: metadata.buildingId,
                  p_host_id: metadata.hostId,
                  p_package_id: storedQuote.packageId,
                  p_boost_level: metadata.level,
                  p_duration_days: metadata.durationDays,
                  p_unit_count: metadata.unitCount,
                  p_pricing_version: metadata.pricingVersion,
                })

                if (activationError) {
                  // The verified webhook invokes the same payment-idempotent RPC.
                  console.error('[payments/callback] Boost activation RPC failed; deferring to webhook', {
                    invoiceId: invoiceIdText,
                    code: activationError.code,
                    message: activationError.message,
                  })
                }
              }
            }
          }
        }
      }
    } catch (error) {
      // The webhook is the source of truth and will recover transient callback failures.
      console.error('[payments/callback] Payment status sync failed; deferring to webhook', error)
    }
  }

  return sendRedirect(event, `/owner/billing?status=${resultFlag}`, 302)
})
