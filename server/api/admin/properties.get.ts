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

  const { data, error } = await admin
    .from('buildings')
    .select(`
      id, name_ar, name_en, category, city, address_text,
      is_active, is_featured, avg_rating, review_count, created_at,
      host:profiles!buildings_host_id_fkey (id, first_name, last_name, phone)
    `)
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) return errorResponse('PROPERTIES_FETCH_FAILED', error.message)
  return successResponse({ properties: data || [] })
})
