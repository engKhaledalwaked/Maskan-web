import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse } from '../../utils/helpers'
import { getOwnerManagementEntitlements } from '../../utils/owner-subscription'
import { resolveSubscriptionTierPricing } from '../../../shared/subscriptionPricing'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const { data: tiers, error: tiersErr } = await supabase
    .from('subscription_tiers')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (tiersErr) return errorResponse('TIERS_FETCH_FAILED', tiersErr.message)

  const { data: subscription, error: subErr } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('host_id', user.id)
    .maybeSingle()

  if (subErr) return errorResponse('SUBSCRIPTION_FETCH_FAILED', subErr.message)

  const management = await getOwnerManagementEntitlements(supabase, user.id)

  const normalizedTiers = (tiers || []).flatMap((tier: any) => {
    const pricing = resolveSubscriptionTierPricing(tier)
    if (!pricing) return []
    return [
      {
        ...tier,
        monthly_price_jod: pricing.monthlyPriceJod,
        extra_unit_price_jod: pricing.extraUnitPriceJod,
        managed_units_limit: pricing.baseManagedUnitsLimit,
        max_extra_units: pricing.maxExtraUnits,
        features: Array.isArray(tier.features) ? tier.features : [],
      },
    ]
  })

  const normalizedSubscription = subscription
    ? {
        ...subscription,
        extra_units: Number.isInteger(Number(subscription.extra_units))
          ? Math.max(0, Number(subscription.extra_units))
          : 0,
      }
    : null

  return successResponse({
    tiers: normalizedTiers,
    subscription: normalizedSubscription,
    management,
  })
})
