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

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()
  if (profile?.role !== 'admin') return forbiddenResponse()

  let admin
  try { admin = getSupabaseServiceClient() } catch { admin = supabase }

  const query = getQuery(event)
  const role = String(query.role || 'all')

  let request = admin
    .from('profiles')
    .select('id, role, first_name, last_name, phone, email, is_active, is_verified, created_at')
    .order('created_at', { ascending: false })
    .limit(200)

  if (['tenant', 'host', 'admin'].includes(role)) {
    request = request.eq('role', role)
  }

  const { data, error } = await request
  if (error) return errorResponse('USERS_FETCH_FAILED', error.message)

  return successResponse({ users: data || [] })
})
