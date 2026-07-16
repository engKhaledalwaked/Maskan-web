import type { SupabaseClient } from '@supabase/supabase-js'

export interface OwnerManagementEntitlements {
  tierCode: string
  managedUnitsLimit: number
  managedUnitsCount: number
  advancedAccess: boolean
  selectionLocked: boolean
}

export async function getOwnerManagementEntitlements(
  supabase: SupabaseClient,
  hostId: string,
): Promise<OwnerManagementEntitlements> {
  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('tier_code, status, management_selection_locked_at')
    .eq('host_id', hostId)
    .maybeSingle()

  const activeTierCode = subscription && ['active', 'trialing'].includes(subscription.status)
    ? subscription.tier_code
    : 'free'

  const { data: tier } = await supabase
    .from('subscription_tiers')
    .select('code, managed_units_limit, advanced_management')
    .eq('code', activeTierCode)
    .maybeSingle()

  const { count } = await supabase
    .from('managed_units')
    .select('id', { count: 'exact', head: true })
    .eq('host_id', hostId)

  return {
    tierCode: tier?.code || 'free',
    managedUnitsLimit: Number(tier?.managed_units_limit ?? 3),
    managedUnitsCount: count || 0,
    advancedAccess: Boolean(tier?.advanced_management),
    selectionLocked: Boolean(subscription?.management_selection_locked_at),
  }
}
