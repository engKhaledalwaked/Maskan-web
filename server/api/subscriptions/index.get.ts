import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
} from '../../utils/helpers'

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

  return successResponse({
    tiers: tiers || [],
    subscription: subscription || null,
  })
})
