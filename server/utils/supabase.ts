import { createClient } from '@supabase/supabase-js'
import { createError, getHeader } from 'h3'
import { SUPABASE_PROJECT } from '../config/supabase'

let anonymousClient: ReturnType<typeof createClient> | null = null
let serviceClient: ReturnType<typeof createClient> | null = null

function getSupabaseSettings() {
  const config = useRuntimeConfig()
  const supabaseUrl = (config.supabaseUrl as string) || SUPABASE_PROJECT.url
  const supabaseKey =
    (config.supabasePublishableKey as string) ||
    (config.supabaseAnonKey as string) ||
    SUPABASE_PROJECT.publishableKey

  if (!supabaseUrl || !supabaseKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Supabase configuration is missing',
    })
  }

  return { supabaseUrl, supabaseKey }
}

export function getSupabaseClient(event: any) {
  const authToken = getHeader(event, 'authorization')?.replace('Bearer ', '')
  const { supabaseUrl, supabaseKey } = getSupabaseSettings()

  if (!authToken) {
    anonymousClient ??= createClient(supabaseUrl, supabaseKey)
    return anonymousClient
  }

  return createClient(
    supabaseUrl,
    supabaseKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      },
    }
  )
}

export function getSupabaseServiceClient() {
  const config = useRuntimeConfig()
  const supabaseUrl = (config.supabaseUrl as string) || SUPABASE_PROJECT.url
  const serviceRoleKey = config.supabaseServiceRoleKey as string

  if (!supabaseUrl || !serviceRoleKey) {
    throw createError({
      statusCode: 503,
      statusMessage: 'SUPABASE_SERVICE_ROLE_KEY is required for private uploads',
    })
  }

  serviceClient ??= createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return serviceClient
}
