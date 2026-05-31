import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
  forbiddenResponse,
} from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Admin check
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  if (profile?.role !== 'admin') return forbiddenResponse()

  const query = getQuery(event)
  const status = String(query.status || 'pending')

  let admin
  try {
    admin = getSupabaseServiceClient()
  } catch {
    admin = supabase
  }

  let request = admin
    .from('host_requests')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)

  if (['pending', 'approved', 'rejected'].includes(status)) {
    request = request.eq('status', status)
  }

  const { data, error } = await request
  if (error) return errorResponse('FETCH_FAILED', error.message)

  // Enrich with signed URLs for ID documents (path stored in id_front_url/id_back_url)
  const enriched = await Promise.all(
    (data || []).map(async (row: any) => {
      const enrichedRow = { ...row }
      if (row.id_front_url) {
        const { data: signed } = await admin.storage
          .from('id-documents')
          .createSignedUrl(row.id_front_url, 600)
        enrichedRow.id_front_signed_url = signed?.signedUrl
      }
      if (row.id_back_url) {
        const { data: signed } = await admin.storage
          .from('id-documents')
          .createSignedUrl(row.id_back_url, 600)
        enrichedRow.id_back_signed_url = signed?.signedUrl
      }
      return enrichedRow
    }),
  )

  return successResponse({ requests: enriched })
})
