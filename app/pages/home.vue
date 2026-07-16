<template>
  <div class="home-page">
    <div class="container">
      <section class="discovery-hero" aria-labelledby="discovery-title">
        <div class="discovery-copy">
          <p class="discovery-kicker">{{ $t('tenant_home.kicker') }}</p>
          <h1 id="discovery-title">{{ $t('tenant_home.title') }}</h1>
          <p>{{ $t('tenant_home.subtitle') }}</p>
        </div>
        <form class="property-search" @submit.prevent="submitSearch">
          <label class="search-field">
            <span>{{ $t('tenant_home.category') }}</span>
            <select v-model="search.category" class="form-input">
              <option value="tourist">{{ $t('categories.tourist') }}</option>
              <option value="student">{{ $t('categories.student') }}</option>
              <option value="residential">{{ $t('categories.residential') }}</option>
            </select>
          </label>
          <label class="search-field">
            <span>{{ $t('tenant_home.city') }}</span>
            <select v-model="search.city" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option value="Amman">{{ $t('cities.amman') }}</option>
              <option value="Irbid">{{ $t('cities.irbid') }}</option>
              <option value="Aqaba">{{ $t('cities.aqaba') }}</option>
            </select>
          </label>
          <label class="search-field">
            <span>{{ $t('booking.rental_type') }}</span>
            <select v-model="search.rentalType" class="form-input">
              <option value="">{{ $t('property.all') }}</option>
              <option value="daily">{{ $t('booking.rental_daily') }}</option>
              <option value="weekly">{{ $t('booking.rental_weekly') }}</option>
              <option value="monthly">{{ $t('booking.rental_monthly') }}</option>
              <option value="yearly">{{ $t('booking.rental_yearly') }}</option>
            </select>
          </label>
          <button class="btn btn-primary search-submit" type="submit">
            <MaskanIcon name="search" mode="dark" size="20px" />
            {{ $t('tenant_home.search') }}
          </button>
        </form>
      </section>

      <!-- Categories -->
      <section class="home-section" id="categories">
        <div class="section-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.browse_kicker') }}</p>
            <h2 class="section-title">{{ $t('tenant_home.browse_title') }}</h2>
          </div>
        </div>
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
        <div class="section-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.recommended_kicker') }}</p>
            <h2 class="section-title">{{ $t('property.suggestions') }}</h2>
          </div>
        </div>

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

        <div v-if="!isLoading" class="property-grid">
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

      <section v-if="recentProperties.length" class="home-section" id="recently-viewed">
        <div class="section-heading">
          <div>
            <p class="section-kicker">{{ $t('tenant_home.continue_kicker') }}</p>
            <h2 class="section-title">{{ $t('tenant_home.recently_viewed') }}</h2>
          </div>
        </div>
        <div class="property-grid recent-grid">
          <PropertyCard
            v-for="prop in recentProperties"
            :key="prop.id"
            :property="prop"
            @toggle-favorite="handleRecentFavorite"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Property, PropertyCategory, RentalType } from '~/types'
import { getDemoProperties } from '~/utils/demoProperties'

const { t } = useI18n()
const localePath = useLocalePath()
const router = useRouter()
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

const search = reactive({
  category: 'tourist' as PropertyCategory,
  city: '',
  rentalType: '' as RentalType | '',
})
const recentProperties = ref<Property[]>([])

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
  loadRecentProperties()
})

async function submitSearch() {
  await router.push({
    path: localePath(`/properties/${search.category}`),
    query: {
      ...(search.city ? { city: search.city } : {}),
      ...(search.rentalType ? { rentalType: search.rentalType } : {}),
    },
  })
}

function loadRecentProperties() {
  try {
    const stored = JSON.parse(localStorage.getItem('maskan_recent_properties') || '[]')
    recentProperties.value = Array.isArray(stored) ? stored.slice(0, 4) : []
  } catch {
    recentProperties.value = []
  }
}

async function handleFavorite(property: any) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) {
    property.saved = saved
  }
}

async function handleRecentFavorite(property: Property) {
  const saved = await toggleFavorite(property.id, property.saved)
  if (saved !== null) {
    property.saved = saved
    localStorage.setItem('maskan_recent_properties', JSON.stringify(recentProperties.value))
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: var(--color-bg);
}

.discovery-hero {
  position: relative;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 0.75fr) minmax(520px, 1.25fr);
  align-items: center;
  gap: var(--space-xl);
  margin-bottom: var(--space-2xl);
  padding: clamp(1.5rem, 4vw, 3rem);
  border-radius: var(--radius-xl);
  color: #fff;
  background:
    radial-gradient(circle at 10% 0%, rgba(255, 107, 53, 0.34), transparent 38%),
    linear-gradient(135deg, var(--color-primary), #174f8f);
  box-shadow: var(--shadow-lg);
}

.discovery-copy { position: relative; z-index: 1; }
.discovery-kicker,
.section-kicker { color: var(--color-cta); font-size: var(--fs-xs); font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
.discovery-copy h1 { color: #fff; font-size: clamp(1.75rem, 3vw, var(--fs-3xl)); line-height: 1.35; margin: var(--space-xs) 0 var(--space-sm); }
.discovery-copy > p:last-child { color: rgba(255,255,255,0.78); line-height: 1.8; }

.property-search {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  align-items: end;
  gap: var(--space-sm);
  padding: var(--space-md);
  border: 1px solid rgba(255,255,255,0.22);
  border-radius: var(--radius-lg);
  background: rgba(255,255,255,0.96);
  box-shadow: var(--shadow-xl);
}

.search-field { display: grid; gap: 4px; color: var(--color-text-secondary); font-size: var(--fs-xs); font-weight: 800; }
.search-field .form-input { min-width: 0; background: var(--color-bg); }
.search-submit { min-height: 48px; padding-inline: var(--space-lg); white-space: nowrap; }

.home-section {
  margin-bottom: var(--space-2xl);
}

.section-heading { display: flex; align-items: end; justify-content: space-between; gap: var(--space-md); margin-bottom: var(--space-lg); }

.section-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: 0;
}

.recent-grid { grid-template-columns: repeat(4, 1fr); }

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
  .discovery-hero { grid-template-columns: 1fr; margin-inline: calc(var(--space-md) * -1); border-radius: 0 0 var(--radius-xl) var(--radius-xl); padding: var(--space-xl) var(--space-md); }
  .property-search { grid-template-columns: 1fr; }
  .search-submit { width: 100%; }
  .recent-grid { display: flex; overflow-x: auto; margin-inline: calc(var(--space-md) * -1); padding: 0 var(--space-md) var(--space-sm); scroll-snap-type: x mandatory; }
  .recent-grid :deep(.property-card) { flex: 0 0 min(82vw, 320px); scroll-snap-align: start; }

  .state-banner {
    align-items: flex-start;
    flex-direction: column;
  }

  .load-more-row .btn {
    width: 100%;
  }
}

@media (min-width: 601px) and (max-width: 1050px) {
  .discovery-hero { grid-template-columns: 1fr; }
  .recent-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
