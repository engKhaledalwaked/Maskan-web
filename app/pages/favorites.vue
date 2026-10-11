<template>
  <div class="favorites-page">
    <div class="container">
      <div class="page-heading">
        <p class="page-kicker">{{ $t('favorites_page.kicker') }}</p>
        <h1 class="page-title" id="favorites-title">{{ $t('favorites_page.title') }}</h1>
        <p>{{ $t('favorites_page.subtitle') }}</p>
      </div>

      <div v-if="isLoading" class="property-grid" aria-busy="true">
        <div v-for="i in 4" :key="i" class="property-card skeleton-card">
          <div class="skeleton skeleton-card__image"></div>
          <div class="skeleton-card__body">
            <div class="skeleton skeleton-line skeleton-line--wide"></div>
            <div class="skeleton skeleton-line"></div>
          </div>
        </div>
      </div>

      <div v-else-if="error" class="state-banner state-banner--error">
        <span>{{ error }}</span>
        <button class="state-banner__action" type="button" @click="fetchFavorites">
          {{ $t('common.retry') }}
        </button>
      </div>

      <!-- Empty State -->
      <div v-else-if="properties.length === 0" class="empty-state" id="favorites-empty">
        <div class="empty-icon">
          <MaskanIcon name="heart" size="64px" />
        </div>
        <h2 class="empty-title">{{ $t('favorites_page.empty') }}</h2>
        <p class="empty-desc">{{ $t('favorites_page.empty_desc') }}</p>
        <NuxtLink :to="localePath('/home')" class="btn btn-primary">
          {{ $t('nav.home') }}
        </NuxtLink>
      </div>

      <!-- Favorites Grid -->
      <div v-else class="property-grid">
        <PropertyCard v-for="prop in properties" :key="prop.id" :property="prop" @toggle-favorite="removeFavorite" />
      </div>
    </div>

    <Teleport to="body">
      <Transition name="toast">
        <div v-if="undoItem" class="undo-toast" role="status" aria-live="polite">
          <span>{{ $t('favorites_page.removed') }}</span>
          <button type="button" :disabled="isUndoing" @click="undoRemove">
            {{ isUndoing ? $t('common.loading') : $t('common.undo') }}
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'default',
  middleware: 'auth',
})

const { t } = useI18n()
const localePath = useLocalePath()
const { properties, isLoading, error, fetchFavorites, toggleFavorite } = useProperties()
const undoItem = ref<{ property: any; index: number } | null>(null)
const isUndoing = ref(false)
let undoTimer: ReturnType<typeof setTimeout> | null = null

useHead({ title: () => `${t('favorites_page.title')} — ${t('app.name')}` })

onMounted(fetchFavorites)

const removeFavorite = async (property: any) => {
  const index = properties.value.findIndex((item) => item.id === property.id)
  const removed = await toggleFavorite(property.id, true)
  if (removed === false) {
    properties.value = properties.value.filter((item) => item.id !== property.id)
    if (undoTimer) clearTimeout(undoTimer)
    undoItem.value = { property: { ...property, saved: false }, index: Math.max(index, 0) }
    undoTimer = setTimeout(() => {
      undoItem.value = null
      undoTimer = null
    }, 6500)
  }
}

async function undoRemove() {
  const pending = undoItem.value
  if (!pending || isUndoing.value) return
  isUndoing.value = true
  const saved = await toggleFavorite(pending.property.id, false)
  if (saved === true) {
    const restored = { ...pending.property, saved: true }
    properties.value.splice(Math.min(pending.index, properties.value.length), 0, restored)
    undoItem.value = null
    if (undoTimer) clearTimeout(undoTimer)
    undoTimer = null
  }
  isUndoing.value = false
}

onBeforeUnmount(() => {
  if (undoTimer) clearTimeout(undoTimer)
})
</script>

<style scoped>
.favorites-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.page-title {
  font-size: var(--fs-2xl);
  font-weight: 800;
  color: var(--color-text-primary);
  margin-bottom: var(--space-xl);
}
.page-heading {
  margin-bottom: var(--space-xl);
}
.page-heading .page-title {
  margin: 0.1rem 0 var(--space-xs);
}
.page-heading > p:last-child {
  color: var(--color-text-secondary);
}
.page-kicker {
  margin: 0;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-3xl) var(--space-lg);
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: var(--space-lg);
  opacity: 0.5;
}

.empty-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: var(--space-sm);
}

.empty-desc {
  font-size: var(--fs-base);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-xl);
  max-width: 400px;
}

.state-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
}

.state-banner--error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.state-banner__action {
  color: inherit;
  background: transparent;
  font-weight: 800;
  text-decoration: underline;
}

.skeleton-card {
  cursor: default;
}
.skeleton-card:hover {
  transform: none;
}
.skeleton-card__image {
  height: 200px;
  border-radius: 0;
}
.skeleton-card__body {
  display: grid;
  gap: var(--space-sm);
  padding: var(--space-md);
}
.skeleton-line {
  height: 14px;
}
.skeleton-line--wide {
  width: 80%;
}

.undo-toast {
  position: fixed;
  inset-inline-start: 50%;
  bottom: calc(1rem + env(safe-area-inset-bottom));
  translate: -50% 0;
  z-index: 1100;
  min-width: min(92vw, 360px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  padding: 0.8rem 1rem;
  border: 1px solid color-mix(in srgb, var(--color-border) 75%, transparent);
  border-radius: var(--radius-lg);
  color: var(--color-text-primary);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.undo-toast button {
  padding: 0.25rem 0.45rem;
  border: 0;
  color: var(--color-cta);
  background: transparent;
  font-weight: 900;
  cursor: pointer;
}
.undo-toast button:disabled {
  opacity: 0.6;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.18s ease,
    translate 0.18s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  translate: -50% 0.75rem;
}

@media (max-width: 600px) {
  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }
  .undo-toast {
    bottom: calc(5.5rem + env(safe-area-inset-bottom));
  }
}
</style>
