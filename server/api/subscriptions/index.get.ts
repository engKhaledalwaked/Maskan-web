import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
} from '../../utils/helpers'
import { getOwnerManagementEntitlements } from '../../utils/owner-subscription'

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

  const tierDefaults: Record<string, { limit: number; features: string[] }> = {
    free: { limit: 3, features: ['basic_tenant_details'] },
    basic: { limit: 15, features: ['advanced_management', 'monthly_reports', 'priority_support'] },
    premium: { limit: -1, features: ['advanced_management', 'advanced_analytics', 'priority_support'] },
  }
  const normalizedTiers = (tiers || []).map((tier: any) => {
    const defaults = tierDefaults[tier.code] || tierDefaults.free
    return {
      ...tier,
      managed_units_limit: Number.isFinite(Number(tier.managed_units_limit))
        ? Number(tier.managed_units_limit)
        : defaults.limit,
      features: defaults.features,
    }
  })

  return successResponse({
    tiers: normalizedTiers,
    subscription: subscription || null,
    management,
  })
})
