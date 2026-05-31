<template>
  <div class="owner-page">
    <div class="container">
      <section class="owner-hero">
        <div>
          <p class="owner-kicker">{{ $t('owner.home.kicker') }}</p>
          <h1>{{ $t('owner.home.title') }}</h1>
          <p>{{ $t('owner.home.subtitle') }}</p>
        </div>
        <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary">
          <MaskanIcon name="addHome" mode="light" size="22px" />
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </section>

      <section class="owner-stats">
        <div class="stat-card">
          <span>{{ $t('owner.home.properties') }}</span>
          <strong>{{ stats.properties }}</strong>
        </div>
        <div class="stat-card">
          <span>{{ $t('owner.home.available_units') }}</span>
          <strong>{{ stats.available }}</strong>
        </div>
        <div class="stat-card">
          <span>{{ $t('owner.home.occupied_units') }}</span>
          <strong>{{ stats.occupied }}</strong>
        </div>
      </section>

      <section class="owner-section">
        <div class="section-heading">
          <h2>{{ $t('owner.home.my_properties') }}</h2>
          <NuxtLink :to="localePath('/owner/manage')">{{ $t('owner.layout.manage') }}</NuxtLink>
        </div>

        <div v-if="isLoading" class="owner-grid">
          <div v-for="i in 3" :key="i" class="owner-property skeleton-block"></div>
        </div>

        <div v-else-if="!properties.length" class="empty-owner">
          <MaskanIcon name="building" size="56px" />
          <h3>{{ $t('owner.home.empty_title') }}</h3>
          <p>{{ $t('owner.home.empty_desc') }}</p>
        </div>

        <div v-else class="owner-grid">
          <article v-for="property in properties" :key="property.id" class="owner-property">
            <img :src="property.image" :alt="property.name" />
            <div class="owner-property-body">
              <span class="category-pill">{{ categoryLabel(property.category) }}</span>
              <h3>{{ property.name }}</h3>
              <p>{{ property.city }} - {{ property.address }}</p>
              <div class="unit-row">
                <span>{{ property.availableUnits }} {{ $t('owner.home.available_short') }}</span>
                <span>{{ property.occupiedUnits }} {{ $t('owner.home.occupied_short') }}</span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const localePath = useLocalePath()
const { t } = useI18n()
const { getAuthHeaders } = useAuth()

useHead({ title: () => t('owner.home.page_title') })

const properties = ref<any[]>([])
const isLoading = ref(true)

const stats = computed(() => ({
  properties: properties.value.length,
  available: properties.value.reduce((sum, item) => sum + Number(item.availableUnits || 0), 0),
  occupied: properties.value.reduce((sum, item) => sum + Number(item.occupiedUnits || 0), 0),
}))

onMounted(fetchOwnerProperties)

async function fetchOwnerProperties() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/owner/properties', {
      headers: await getAuthHeaders(),
    })
    properties.value = response.success ? response.data.properties : []
  } finally {
    isLoading.value = false
  }
}

function categoryLabel(category: string) {
  if (category === 'tourist') return t('owner.category.tourist')
  if (category === 'student') return t('owner.category.student')
  return t('owner.category.residential')
}
</script>

<style scoped>
.owner-page {
  min-height: 100vh;
}

.owner-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
  margin-bottom: var(--space-xs);
}

.owner-hero h1 {
  font-size: var(--fs-2xl);
  color: var(--color-text-primary);
  margin-bottom: var(--space-xs);
}

.owner-hero p {
  color: var(--color-text-secondary);
  max-width: 620px;
}

.owner-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
}

.stat-card,
.owner-property,
.empty-owner {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.stat-card {
  padding: var(--space-lg);
  display: grid;
  gap: var(--space-xs);
}

.stat-card span {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.stat-card strong {
  color: var(--color-primary);
  font-size: var(--fs-3xl);
  line-height: 1;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-md);
}

.section-heading h2 {
  font-size: var(--fs-xl);
}

.section-heading a {
  color: var(--color-cta);
  font-weight: 800;
}

.owner-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-lg);
}

.owner-property {
  overflow: hidden;
}

.owner-property img {
  width: 100%;
  height: 170px;
  object-fit: cover;
  background: #eaf1fb;
}

.owner-property-body {
  padding: var(--space-md);
}

.category-pill {
  display: inline-flex;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-full);
  background: var(--color-cta-light);
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  margin-bottom: var(--space-xs);
}

.owner-property h3 {
  font-size: var(--fs-md);
  margin-bottom: 2px;
}

.owner-property p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-sm);
}

.unit-row {
  display: flex;
  gap: var(--space-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.empty-owner {
  min-height: 260px;
  display: grid;
  place-items: center;
  text-align: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
  color: var(--color-text-secondary);
}

.empty-owner h3 {
  color: var(--color-text-primary);
}

.skeleton-block {
  min-height: 280px;
}

@media (max-width: 860px) {
  .owner-hero {
    align-items: flex-start;
    flex-direction: column;
  }

  .owner-stats,
  .owner-grid {
    grid-template-columns: 1fr;
  }
}
</style>
