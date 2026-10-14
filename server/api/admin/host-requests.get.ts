import { getSupabaseClient, getSupabaseServiceClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import { errorResponse, successResponse, unauthorizedResponse, forbiddenResponse } from '../../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  // Admin check
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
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
    .select('id, first_name, last_name, phone, email, status, rejection_reason, reviewed_by, reviewed_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100)

  if (['pending', 'approved', 'rejected'].includes(status)) {
    request = request.eq('status', status)
  }

  const { data, error } = await request
  if (error) return errorResponse('FETCH_FAILED', error.message)

  return successResponse({ requests: data || [] })
})
