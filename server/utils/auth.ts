import type { SupabaseClient } from '@supabase/supabase-js'
import { unauthorizedResponse } from './helpers'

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

export function getMetadataFavoriteIds(user: any) {
  const ids = user?.user_metadata?.maskan_favorites
  return Array.isArray(ids)
    ? ids.filter((id) => typeof id === 'string')
    : []
}

export async function setMetadataFavoriteIds(
  supabase: SupabaseClient,
  user: any,
  ids: string[]
) {
  const uniqueIds = [...new Set(ids.filter((id) => typeof id === 'string' && id.length > 0))]
  const metadata = user?.user_metadata || {}

  return await supabase.auth.updateUser({
    data: {
      ...metadata,
      maskan_favorites: uniqueIds,
    },
  })
}
