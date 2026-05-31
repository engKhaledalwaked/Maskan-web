import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cachedClient: SupabaseClient | null = null

export function useSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient

  const config = useRuntimeConfig()
  const url = (config.public.supabaseUrl as string) || ''
  const anonKey = (config.public.supabaseAnonKey as string) || ''

  if (!url || !anonKey) {
    throw new Error('Supabase client is not configured')
  }

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })

  if (import.meta.client) {
    const accessToken = useCookie<string | null>('maskan_access_token').value
    const refreshToken = useCookie<string | null>('maskan_refresh_token').value
    if (accessToken && refreshToken) {
      cachedClient.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).catch(() => {})
    }
  }

  return cachedClient
}
