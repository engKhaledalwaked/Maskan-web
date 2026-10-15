import type { SupabaseClient } from '@supabase/supabase-js'
import { isSubscriptionPeriodCurrent, resolveSubscriptionTierPricing } from '../../shared/subscriptionPricing'

export interface OwnerManagementEntitlements {
  tierCode: string
  baseManagedUnitsLimit: number
  extraUnits: number
  maxExtraUnits: number
  /** Total plan slots (Maskan units + external properties); -1 = unlimited. */
  managedUnitsLimit: number
  /** Slots in use: managed Maskan units plus external properties. */
  managedUnitsCount: number
  externalPropertiesCount: number
  /** Slots left for Maskan units after external properties; -1 = unlimited. */
  unitSelectionLimit: number
  advancedAccess: boolean
  selectionLocked: boolean
}

export async function getEffectiveManagedUnitIds(
  supabase: SupabaseClient,
  hostId: string,
  managedUnitsLimit: number,
): Promise<{ unitIds: Set<string>; error: any }> {
  let query: any = supabase
    .from('managed_units')
    .select('unit_id')
    .eq('host_id', hostId)
    .order('created_at', { ascending: true })
    .order('unit_id', { ascending: true })

  if (managedUnitsLimit !== -1) {
    query = query.limit(Math.max(0, Math.trunc(managedUnitsLimit)))
  }

  const { data, error } = await query
  return {
    unitIds: new Set<string>((data || []).map((row: any) => row.unit_id)),
    error,
  }
}

export async function getOwnerManagementEntitlements(
  supabase: SupabaseClient,
  hostId: string,
): Promise<OwnerManagementEntitlements> {
  const { data: subscription } = await supabase.from('subscriptions').select('*').eq('host_id', hostId).maybeSingle()

  const subscriptionIsCurrent = Boolean(
    subscription && isSubscriptionPeriodCurrent(subscription.status, subscription.current_period_end),
  )

  const activeTierCode = subscriptionIsCurrent ? subscription.tier_code : 'free'

  const { data: tier } = await supabase.from('subscription_tiers').select('*').eq('code', activeTierCode).maybeSingle()

  const pricing =
    resolveSubscriptionTierPricing(tier || { code: 'free' }) || resolveSubscriptionTierPricing({ code: 'free' })!
  const rawExtraUnits = subscriptionIsCurrent ? Number(subscription.extra_units ?? 0) : 0
  const extraUnits =
    Number.isInteger(rawExtraUnits) && rawExtraUnits >= 0 ? Math.min(rawExtraUnits, pricing.maxExtraUnits) : 0

  const [{ count: unitCount }, { count: externalCount }] = await Promise.all([
    supabase.from('managed_units').select('id', { count: 'exact', head: true }).eq('host_id', hostId),
    supabase.from('managed_external_properties').select('id', { count: 'exact', head: true }).eq('host_id', hostId),
  ])
  const managedUnitsLimit = pricing.baseManagedUnitsLimit + extraUnits
  const externalPropertiesCount = externalCount || 0

  return {
    tierCode: pricing.code,
    baseManagedUnitsLimit: pricing.baseManagedUnitsLimit,
    extraUnits,
    maxExtraUnits: pricing.maxExtraUnits,
    managedUnitsLimit,
    managedUnitsCount: (unitCount || 0) + externalPropertiesCount,
    externalPropertiesCount,
    unitSelectionLimit: managedUnitsLimit === -1 ? -1 : Math.max(0, managedUnitsLimit - externalPropertiesCount),
    advancedAccess: Boolean(tier?.advanced_management),
    selectionLocked: Boolean(subscription?.management_selection_locked_at),
  }
}
