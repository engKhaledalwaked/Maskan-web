<template>
  <div class="home-page">
    <div class="container">
      <!-- Categories -->
      <section class="home-section" id="categories">
        <div class="categories-row">
          <NuxtLink
            v-for="cat in categories"
            :key="cat.key"
            :to="localePath(cat.route)"
            class="category-card"
          >
            <img
              :src="cat.image"
              :alt="$t(cat.label)"
              class="category-card-image"
              loading="eager"
            >
            <div class="category-card-overlay">
              <span class="category-card-icon">
                <MaskanIcon :name="cat.icon" mode="light" size="40px" />
              </span>
              <span class="category-card-title">{{ $t(cat.label) }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>

      <!-- Suggestions -->
      <section class="home-section" id="suggestions">
        <h2 class="section-title">{{ $t('property.suggestions') }}</h2>

        <div v-if="usingFallback" class="state-banner state-banner--info">
          {{ $t('property.fallback_notice') }}
        </div>

        <div v-if="error" class="state-banner state-banner--error">
          <span>{{ error }}</span>
          <button class="state-banner__action" type="button" @click="fetchProperties()">
            {{ $t('common.retry') }}
          </button>
        </div>

        <div v-if="isLoading" class="property-grid" aria-busy="true">
          <div v-for="i in 4" :key="i" class="property-card skeleton-card">
            <div class="skeleton skeleton-card__image"></div>
            <div class="skeleton-card__body">
              <div class="skeleton skeleton-line skeleton-line--wide"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line skeleton-line--short"></div>
            </div>
          </div>
        </div>

        <div class="property-grid">
          <PropertyCard
            v-for="prop in displayProperties"
            :key="prop.id"
            :property="prop"
            @toggle-favorite="handleFavorite"
          />
        </div>

        <div v-if="!isLoading && !error && !displayProperties.length" class="empty-state compact">
          <MaskanIcon name="home" size="56px" />
          <h3>{{ $t('property.no_results') }}</h3>
        </div>

        <div v-if="canLoadMore" class="load-more-row">
          <button class="btn btn-secondary" type="button" :disabled="isLoadingMore" @click="loadMore">
            {{ isLoadingMore ? $t('common.loading') : $t('common.load_more') }}
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { getDemoProperties } from '~/utils/demoProperties'

const { t } = useI18n()
const localePath = useLocalePath()
const {
  properties,
  isLoading,
  isLoadingMore,
  error,
  usingFallback,
  hasLoaded,
  pagination,
  fetchProperties,
  loadMore,
  toggleFavorite,
} = useProperties()

useHead({ title: () => `${t('nav.home')} — ${t('app.name')}` })

definePageMeta({
  layout: 'default',
})

const categories = [
  { key: 'tourist', icon: 'bed', label: 'categories.tourist', image: '/images/sections/tourist-apartments-rooms.webp', route: '/properties/tourist' },
  { key: 'student', icon: 'student', label: 'categories.student', image: '/images/sections/student-housing.webp', route: '/properties/student' },
  { key: 'residential', icon: 'building', label: 'categories.residential', image: '/images/sections/residential-apartments.webp', route: '/properties/residential' },
]

const displayProperties = computed(() => {
  if (properties.value.length) return properties.value
  if (import.meta.dev && hasLoaded.value && !error.value) return getDemoProperties()
  return []
})

const canLoadMore = computed(() =>
  !isLoading.value &&
  !error.value &&
  pagination.value.page < pagination.value.totalPages
)

onMounted(() => {
  fetchProperties()
})

async function handleFavorite(property: any) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) {
    property.saved = saved
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.home-section {
  margin-bottom: var(--space-2xl);
}

.section-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: var(--space-lg);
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

.state-banner--info {
  background: var(--color-cta-light);
  color: var(--color-cta);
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

.skeleton-line--short {
  width: 45%;
}

.empty-state.compact {
  display: grid;
  place-items: center;
  gap: var(--space-sm);
  min-height: 240px;
  color: var(--color-text-secondary);
}

.load-more-row {
  display: flex;
  justify-content: center;
  margin-top: var(--space-xl);
}

@media (max-width: 600px) {
  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }

  .load-more-row .btn {
    width: 100%;
  }
}
</style>
