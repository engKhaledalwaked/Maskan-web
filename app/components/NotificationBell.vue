<template>
  <div class="bell-wrapper" v-click-away="close">
    <button
      class="bell-btn"
      :aria-label="$t('notifications.title')"
      :aria-expanded="open"
      @click="toggle"
    >
      <MaskanIcon name="bell" size="22px" mode="dark" />
      <span v-if="unreadCount > 0" class="bell-badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
    </button>

    <Transition name="bell-pop">
      <div v-if="open" class="bell-panel" role="menu">
        <header class="bell-head">
          <h3>{{ $t('notifications.title') }}</h3>
          <button v-if="unreadCount > 0" class="btn-link" type="button" @click="markAllRead">
            {{ $t('notifications.mark_all_read') }}
          </button>
        </header>

        <ul v-if="notifications.length" class="bell-list">
          <li
            v-for="n in notifications.slice(0, 8)"
            :key="n.id"
            class="bell-item"
            :class="{ unread: !n.is_read }"
            @click="onNotificationClick(n)"
          >
            <strong>{{ locale === 'ar' ? n.title_ar : n.title_en }}</strong>
            <p v-if="locale === 'ar' ? n.body_ar : n.body_en">
              {{ locale === 'ar' ? n.body_ar : n.body_en }}
            </p>
            <small>{{ formatRelative(n.created_at) }}</small>
          </li>
        </ul>

        <p v-else class="bell-empty">{{ $t('notifications.empty') }}</p>

        <NuxtLink :to="localePath('/notifications')" class="bell-foot" @click="close">
          {{ $t('notifications.see_all') }}
        </NuxtLink>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const { locale, t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
const {
  notifications,
  unreadCount,
  fetchNotifications,
  markRead,
  markAllRead,
  startRealtime,
} = useNotifications()
const { isAuthenticated } = useAuth()

const open = ref(false)

function toggle() {
  open.value = !open.value
  if (open.value && !notifications.value.length) {
    fetchNotifications({ limit: 10 })
  }
}

function close() {
  open.value = false
}

async function onNotificationClick(notification: any) {
  if (!notification.is_read) {
    await markRead([notification.id])
  }
  close()
  if (notification.link_url) {
    if (notification.link_url.startsWith('http')) {
      window.location.href = notification.link_url
    } else {
      router.push(localePath(notification.link_url))
    }
  }
}

function formatRelative(value: string) {
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return t('notifications.just_now')
  if (minutes < 60) return t('notifications.minutes_ago', { n: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('notifications.hours_ago', { n: hours })
  const days = Math.floor(hours / 24)
  return t('notifications.days_ago', { n: days })
}

const vClickAway = {
  mounted(el: HTMLElement, binding: any) {
    el.__clickAway__ = (event: MouseEvent) => {
      if (!el.contains(event.target as Node)) binding.value()
    }
    document.addEventListener('click', el.__clickAway__)
  },
  unmounted(el: HTMLElement) {
    if (el.__clickAway__) document.removeEventListener('click', el.__clickAway__)
  },
}

onMounted(() => {
  if (isAuthenticated.value) {
    fetchNotifications({ limit: 10 })
    startRealtime()
  }
})

watch(isAuthenticated, (auth) => {
  if (auth) {
    fetchNotifications({ limit: 10 })
    startRealtime()
  }
})
</script>

<style scoped>
.bell-wrapper { position: relative; }
.bell-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.45rem;
  border-radius: var(--radius-md);
  position: relative;
  color: var(--color-text-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bell-btn:hover { background: var(--color-surface-hover); }

.bell-badge {
  position: absolute;
  top: 0;
  inset-inline-end: 0;
  background: var(--color-cta);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  border-radius: var(--radius-full);
  padding: 1px 5px;
  min-width: 18px;
  text-align: center;
}

.bell-panel {
  position: absolute;
  top: calc(100% + 8px);
  inset-inline-end: 0;
  width: 340px;
  max-height: 70vh;
  overflow-y: auto;
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xl);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.bell-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-md);
  border-bottom: 1px solid var(--color-border-light);
}
.bell-head h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-md);
}
.btn-link {
  background: transparent;
  border: none;
  color: var(--color-cta);
  cursor: pointer;
  font-size: var(--fs-xs);
  font-weight: 700;
}

.bell-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.bell-item {
  padding: var(--space-md);
  border-bottom: 1px solid var(--color-border-light);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bell-item:hover { background: var(--color-surface-hover); }
.bell-item.unread { background: rgba(255, 107, 53, 0.06); }
.bell-item strong { color: var(--color-text-primary); font-size: var(--fs-sm); }
.bell-item p { margin: 0; color: var(--color-text-secondary); font-size: var(--fs-xs); line-height: 1.5; }
.bell-item small { color: var(--color-text-tertiary); font-size: 11px; }

.bell-empty {
  padding: var(--space-lg);
  text-align: center;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.bell-foot {
  text-align: center;
  padding: var(--space-sm);
  font-size: var(--fs-xs);
  color: var(--color-cta);
  font-weight: 700;
  border-top: 1px solid var(--color-border-light);
}

.bell-pop-enter-active, .bell-pop-leave-active { transition: all 0.15s ease; }
.bell-pop-enter-from, .bell-pop-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 600px) {
  .bell-panel { width: 280px; }
}
</style>
