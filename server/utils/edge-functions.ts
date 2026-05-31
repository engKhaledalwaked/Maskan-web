import { createError } from 'h3'
import { SUPABASE_PROJECT } from '../config/supabase'

interface InvokeOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  headers?: Record<string, string>
}

export async function invokeEdgeFunction<T = unknown>(
  name: string,
  { method = 'POST', body, headers = {} }: InvokeOptions = {},
): Promise<T> {
  const config = useRuntimeConfig()
  const baseUrl = (config.supabaseUrl as string) || SUPABASE_PROJECT.url
  const anonKey =
    (config.supabasePublishableKey as string) ||
    (config.supabaseAnonKey as string) ||
    SUPABASE_PROJECT.publishableKey

  if (!baseUrl) {
    throw createError({ statusCode: 500, statusMessage: 'Supabase URL is not configured' })
  }

  const url = `${baseUrl.replace(/\/$/, '')}/functions/v1/${name}`

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  let payload: any = null
  const text = await res.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { raw: text }
    }
  }

  if (!res.ok) {
    const message = payload?.error || res.statusText || 'edge_function_error'
    throw createError({
      statusCode: res.status,
      statusMessage: message,
      data: payload,
    })
  }

  return payload as T
}
