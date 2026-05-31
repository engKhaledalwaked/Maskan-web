import type { RealtimeChannel } from '@supabase/supabase-js'

interface Notification {
  id: string
  user_id: string
  type: string
  title_ar: string
  title_en: string
  body_ar: string | null
  body_en: string | null
  link_url: string | null
  related_id: string | null
  is_read: boolean
  read_at: string | null
  created_at: string
}

let channel: RealtimeChannel | null = null

export function useNotifications() {
  const { getAuthHeaders, user, isAuthenticated } = useAuth()
  const supabase = useSupabaseClient()

  const notifications = useState<Notification[]>('notifications_list', () => [])
  const unreadCount = useState<number>('notifications_unread', () => 0)
  const isLoading = useState<boolean>('notifications_loading', () => false)

  async function fetchNotifications(opts: { unread?: boolean; limit?: number } = {}) {
    if (!isAuthenticated.value) return
    isLoading.value = true
    try {
      const params = new URLSearchParams()
      if (opts.unread) params.set('unread', 'true')
      if (opts.limit) params.set('limit', String(opts.limit))
      const query = params.toString() ? `?${params}` : ''
      const response = await $fetch<any>(`/api/notifications${query}`, {
        headers: await getAuthHeaders(),
      })
      if (response.success) {
        notifications.value = response.data?.notifications || []
        unreadCount.value = response.data?.unreadCount ?? 0
      }
    } finally {
      isLoading.value = false
    }
  }

  async function markRead(ids: string[]) {
    if (!ids.length) return
    await $fetch('/api/notifications/mark-read', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { ids },
    })
    notifications.value = notifications.value.map((n) =>
      ids.includes(n.id) ? { ...n, is_read: true } : n,
    )
    unreadCount.value = notifications.value.filter((n) => !n.is_read).length
  }

  async function markAllRead() {
    await $fetch('/api/notifications/mark-read', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { all: true },
    })
    notifications.value = notifications.value.map((n) => ({ ...n, is_read: true }))
    unreadCount.value = 0
  }

  function startRealtime() {
    if (!import.meta.client) return
    if (!user.value?.id) return
    if (channel) return

    channel = supabase
      .channel(`notifications:${user.value.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.value.id}`,
        },
        (payload) => {
          const incoming = payload.new as Notification
          notifications.value = [incoming, ...notifications.value].slice(0, 50)
          unreadCount.value += 1
        },
      )
      .subscribe()
  }

  function stopRealtime() {
    if (channel) {
      supabase.removeChannel(channel)
      channel = null
    }
  }

  return {
    notifications,
    unreadCount,
    isLoading,
    fetchNotifications,
    markRead,
    markAllRead,
    startRealtime,
    stopRealtime,
  }
}
