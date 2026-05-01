<template>
  <div class="favorites-page">
    <div class="container">
      <h1 class="page-title" id="favorites-title">{{ $t('favorites_page.title') }}</h1>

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
        <PropertyCard
          v-for="prop in properties"
          :key="prop.id"
          :property="prop"
          @toggle-favorite="removeFavorite"
        />
      </div>
    </div>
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

useHead({ title: () => `${t('favorites_page.title')} — ${t('app.name')}` })

onMounted(fetchFavorites)

const removeFavorite = async (property: any) => {
  const removed = await toggleFavorite(property.id, true)
  if (removed === false) {
    properties.value = properties.value.filter((item) => item.id !== property.id)
  }
}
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

.skeleton-card { cursor: default; }
.skeleton-card:hover { transform: none; }
.skeleton-card__image { height: 200px; border-radius: 0; }
.skeleton-card__body { display: grid; gap: var(--space-sm); padding: var(--space-md); }
.skeleton-line { height: 14px; }
.skeleton-line--wide { width: 80%; }

@media (max-width: 600px) {
  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
