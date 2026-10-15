/** Payload of a JWT without verifying it. Only for checks that can deny, never grant. */
export function decodeJwtPayload(token: string | undefined): Record<string, any> | null {
  const payload = token?.split('.')[1]
  if (!payload) return null
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
}

/** Showcase accounts are flagged in app_metadata, which only the Auth admin API can set. */
export function isShowcaseClaims(claims: Record<string, any> | null | undefined) {
  return claims?.app_metadata?.showcase === true
}
