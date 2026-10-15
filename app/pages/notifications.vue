<template>
  <div class="notifications-page">
    <div class="container-md">
      <header class="page-head">
        <h1>{{ $t('notifications.title') }}</h1>
        <button v-if="unreadCount > 0" type="button" class="btn btn-ghost" @click="markAllRead">
          {{ $t('notifications.mark_all_read') }}
        </button>
      </header>

      <div v-if="isLoading && !notifications.length" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else-if="!notifications.length" class="empty-state">
        <div class="empty-icon"><MaskanIcon name="bell" size="64px" /></div>
        <h2>{{ $t('notifications.empty_title') }}</h2>
        <p>{{ $t('notifications.empty_desc') }}</p>
      </div>

      <ul v-else class="notif-list">
        <li v-for="n in notifications" :key="n.id">
          <button type="button" class="notif-item" :class="{ unread: !n.is_read }" @click="open(n)">
            <span class="notif-icon">
              <MaskanIcon :name="iconFor(n.type)" size="22px" />
            </span>
            <span class="notif-body">
              <strong>{{ locale === 'ar' ? n.title_ar : n.title_en }}</strong>
              <span v-if="locale === 'ar' ? n.body_ar : n.body_en" class="notif-copy">
                {{ locale === 'ar' ? n.body_ar : n.body_en }}
              </span>
              <small
                ><bdi>{{ formatDateTime(n.created_at) }}</bdi></small
              >
            </span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })

const { locale, t } = useI18n()
const { formatDateTime } = useUtils()
const localePath = useLocalePath()
const router = useRouter()
const { notifications, unreadCount, isLoading, fetchNotifications, markRead, markAllRead } = useNotifications()

useHead({ title: () => `${t('notifications.title')} — ${t('app.name')}` })

const { openRentalConfirmation } = useRentalConfirmation()

async function open(notification: any) {
  if (!notification.is_read) await markRead([notification.id])
  if (notification.type === 'rental_confirmation' && notification.related_id) {
    openRentalConfirmation(notification.related_id)
    return
  }
  if (notification.link_url) {
    router.push(localePath(notification.link_url))
  }
}

function iconFor(type: string): string {
  if (type.startsWith('booking')) return 'calendar'
  if (type === 'review_received') return 'review'
  if (type.startsWith('payment')) return 'wallet'
  if (type === 'host_approved') return 'check'
  if (type === 'host_rejected') return 'shield'
  if (type === 'boost_activated') return 'stats'
  if (type === 'rental_confirmation') return 'home'
  return 'bell'
}

onMounted(() => fetchNotifications({ limit: 50 }))
</script>

<style scoped>
.notifications-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) 0;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-lg);
}
.page-head h1 {
  font-size: var(--fs-2xl);
  margin: 0;
  color: var(--color-text-primary);
}

.empty-state {
  text-align: center;
  padding: var(--space-2xl) 0;
}
.empty-icon {
  color: var(--color-text-tertiary);
  margin-bottom: var(--space-md);
}
.empty-state h2 {
  font-size: var(--fs-lg);
  color: var(--color-text-primary);
  margin-bottom: var(--space-xs);
}
.empty-state p {
  color: var(--color-text-secondary);
}

.notif-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.notif-item {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-md);
  padding: var(--space-md);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast);
  width: 100%;
  color: inherit;
  font: inherit;
  text-align: start;
}
.notif-item:hover {
  background: var(--color-surface-hover);
}
.notif-item.unread {
  border-color: var(--color-cta);
  background: rgba(255, 107, 53, 0.04);
}

.notif-icon {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-cta);
  display: flex;
  align-items: center;
  justify-content: center;
}

.notif-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.notif-body strong {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
}
.notif-copy {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.notif-body small {
  color: var(--color-text-tertiary);
  font-size: 11px;
  margin-top: 4px;
}
</style>
