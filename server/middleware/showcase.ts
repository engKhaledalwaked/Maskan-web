import { errorResponse } from '../utils/helpers'
import { decodeJwtPayload, isShowcaseClaims } from '../utils/showcase'

// Session endpoints a showcase visitor still needs; everything else that writes is refused.
const ALLOWED_WRITES = new Set(['/api/auth/login', '/api/auth/host-login', '/api/auth/logout', '/api/auth/refresh'])

/**
 * Showcase accounts are read-only. The JWT is decoded without verification on
 * purpose: this check can only refuse a request, never grant access, and every
 * allowed request is still authenticated by Supabase further down.
 */
export default defineEventHandler((event) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(event.method)) return
  const path = getRequestURL(event).pathname
  if (!path.startsWith('/api/') || ALLOWED_WRITES.has(path)) return

  const token = getHeader(event, 'authorization')?.replace('Bearer ', '')
  if (!isShowcaseClaims(decodeJwtPayload(token))) return

  // Same shape as other API errors so the UI shows the message where it shows any failure.
  return errorResponse('SHOWCASE_READ_ONLY', 'هذا حساب عرض: يمكنك التصفح بحرية، لكن الحفظ والتعديل معطّلان')
})
