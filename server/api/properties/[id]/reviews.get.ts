import { getSupabaseClient } from '../../../utils/supabase'
import { errorResponse, successResponse, notFoundResponse } from '../../../utils/helpers'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) return notFoundResponse('العقار')

  const supabase = getSupabaseClient(event)

  const { data, error } = await supabase
    .from('reviews')
    .select(
      `
      id,
      rating,
      comment,
      created_at,
      reviewer:profiles!reviews_reviewer_id_fkey (
        id,
        first_name,
        last_name,
        avatar_url
      )
    `,
    )
    .eq('building_id', id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) return errorResponse('REVIEWS_FETCH_FAILED', error.message)

  return successResponse({ reviews: data || [] })
})
