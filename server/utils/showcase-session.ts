import type { Session } from '@supabase/supabase-js'
import { getSupabaseRefreshClient, getSupabaseServiceClient } from './supabase'
import { isShowcaseClaims } from './showcase'

/**
 * Issues a fresh session for a showcase account whose sessions were revoked
 * (a visitor can sign every device out through the Auth API). The claims come
 * from an unverified token, so the account itself must be a showcase account;
 * its credentials are public anyway, so this never grants access to anyone else.
 */
export async function renewShowcaseSession(claims: Record<string, any> | null): Promise<Session | null> {
  if (!isShowcaseClaims(claims) || typeof claims?.sub !== 'string') return null
  try {
    const admin = getSupabaseServiceClient()
    const { data: found } = await admin.auth.admin.getUserById(claims.sub)
    if (!found?.user?.email || !isShowcaseClaims(found.user)) return null

    const { data: link } = await admin.auth.admin.generateLink({ type: 'magiclink', email: found.user.email })
    const tokenHash = link?.properties?.hashed_token
    if (!tokenHash) return null

    const { data } = await getSupabaseRefreshClient().auth.verifyOtp({ type: 'magiclink', token_hash: tokenHash })
    return data.session ?? null
  } catch {
    return null
  }
}
