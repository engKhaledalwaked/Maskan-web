import { getSupabaseClient } from '../../utils/supabase'
import { getCurrentUser } from '../../utils/auth'
import {
  errorResponse,
  successResponse,
  unauthorizedResponse,
} from '../../utils/helpers'

interface Body {
  ids?: string[]
  all?: boolean
}

export default defineEventHandler(async (event) => {
  const supabase = getSupabaseClient(event)
  const user = await getCurrentUser(supabase)
  if (!user) return unauthorizedResponse()

  const body = (await readBody(event)) as Body

  const update = supabase
    .from('notifications')
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .eq('is_read', false)

  const query = body.all ? update : update.in('id', body.ids || [])

  const { error } = await query
  if (error) return errorResponse('MARK_READ_FAILED', error.message)

  return successResponse({ updated: true })
})
