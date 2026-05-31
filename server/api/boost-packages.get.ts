import { getSupabaseClient } from '../utils/supabase'
import { errorResponse, successResponse } from '../utils/helpers'

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const { data, error } = await supabase
    .from('boost_packages')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) return errorResponse('PACKAGES_FETCH_FAILED', error.message)
  return successResponse({ packages: data || [] })
})
