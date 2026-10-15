import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { ApiResponse } from '../../app/types'
import { forbiddenResponse, unauthorizedResponse } from './helpers'
import { getSupabaseClient } from './supabase'

export async function getCurrentUser(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    return null
  }

  return data.user
}

export function requireAuthResponse() {
  return unauthorizedResponse()
}

/** Resolves the caller's client and user, requiring a property-owner (host) account. */
export async function requireHost(
  event: any,
): Promise<{ supabase: SupabaseClient; user: User } | { response: ApiResponse }> {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return { response: unauthorizedResponse() }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (profile?.role !== 'host') return { response: forbiddenResponse() }

  return { supabase, user }
}

export function getMetadataFavoriteIds(user: any) {
  const ids = user?.user_metadata?.maskan_favorites
  return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
}

export async function setMetadataFavoriteIds(supabase: SupabaseClient, user: any, ids: string[]) {
  const uniqueIds = [...new Set(ids.filter((id) => typeof id === 'string' && id.length > 0))]
  const metadata = user?.user_metadata || {}

  return await supabase.auth.updateUser({
    data: {
      ...metadata,
      maskan_favorites: uniqueIds,
    },
  })
}
