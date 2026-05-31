import { getSupabaseServiceClient } from './supabase'

function normalizePhone(input: string): string {
  const digits = String(input || '').replace(/[^\d]/g, '')
  if (digits.startsWith('962')) return `+${digits}`
  if (digits.startsWith('00962')) return `+${digits.slice(2)}`
  if (digits.startsWith('07') || digits.startsWith('7')) {
    return `+962${digits.replace(/^0/, '')}`
  }
  return input.startsWith('+') ? input : `+${digits}`
}

function normalizeTarget(target: string, channel: 'phone' | 'email'): string {
  return channel === 'phone' ? normalizePhone(target) : target.trim().toLowerCase()
}

/**
 * Confirms that a verified OTP exists for the given target+purpose.
 * The OTP is consumed (deleted) after a successful match so it cannot be reused.
 * Returns true if a verified OTP was found and consumed.
 */
export async function consumeVerifiedOtp(params: {
  identifier: string
  channel: 'phone' | 'email'
  purpose: 'registration' | 'password_change' | 'phone_change' | 'email_change'
  code?: string
}): Promise<boolean> {
  const target = normalizeTarget(params.identifier, params.channel)
  const supabase = getSupabaseServiceClient()

  const query = supabase
    .from('otp_verifications')
    .select('id, code, verified, expires_at')
    .eq('target', target)
    .eq('target_type', params.channel)
    .eq('purpose', params.purpose)
    .eq('verified', true)
    .order('created_at', { ascending: false })
    .limit(1)

  const { data, error } = await query.maybeSingle()
  if (error || !data) return false

  if (params.code && data.code !== params.code.trim()) return false
  if (new Date(data.expires_at).getTime() + 5 * 60_000 < Date.now()) return false

  // Consume the OTP so it cannot be replayed.
  await supabase.from('otp_verifications').delete().eq('id', data.id)
  return true
}
