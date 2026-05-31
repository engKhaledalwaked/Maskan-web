<template>
  <div class="owner-page">
    <div class="container">
      <div class="section-heading">
        <div>
          <p class="owner-kicker">{{ $t('owner.manage.kicker') }}</p>
          <h1>{{ $t('owner.manage.title') }}</h1>
        </div>
        <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary">
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </div>

      <div v-if="isLoading" class="manage-list">
        <div v-for="i in 3" :key="i" class="manage-item skeleton-block"></div>
      </div>

      <div v-else class="manage-list">
        <article
          v-for="property in properties"
          :key="property.id"
          class="manage-item"
        >
          <img :src="property.image" :alt="property.name" />
          <div class="manage-content">
            <div class="manage-title-row">
              <div>
                <h2>{{ property.name }}</h2>
                <p>{{ property.city }} - {{ property.address }}</p>
              </div>
              <span class="status-pill" :class="{ boosted: property.featured }">
                {{ property.featured ? $t('owner.manage.boosted') : $t('owner.manage.normal') }}
              </span>
            </div>
            <div class="manage-metrics">
              <span>{{ property.unitsCount }} {{ $t('owner.manage.unit') }}</span>
              <span>{{ property.availableUnits }} {{ $t('owner.home.available_short') }}</span>
              <span>{{ property.occupiedUnits }} {{ $t('owner.home.occupied_short') }}</span>
              <span>{{ property.rating.toFixed(1) }} {{ $t('owner.manage.rating') }}</span>
            </div>
            <div class="manage-actions">
              <NuxtLink :to="localePath(`/owner/${property.id}`)" class="view-details-btn">
                {{ $t('owner.manage.view_details') }} ←
              </NuxtLink>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                @click="openBoost(property)"
              >
                <MaskanIcon name="stats" size="16px" />
                {{ $t('boost.title') }}
              </button>
            </div>
          </div>
        </article>
      </div>

      <div v-if="!isLoading && !properties.length" class="empty-owner">
        <MaskanIcon name="stats" size="56px" />
        <h3>{{ $t('owner.manage.empty_title') }}</h3>
        <p>{{ $t('owner.manage.empty_desc') }}</p>
      </div>
    </div>

    <BoostModal v-model="boostOpen" :building="boostBuilding" />

    <Teleport to="body">
      <div v-if="showIntro" class="modal-overlay" @click.self="closeIntro">
        <div class="modal-content owner-intro">
          <button class="modal-close" type="button" @click="closeIntro">×</button>
          <MaskanIcon name="stats" size="62px" />
          <h2>{{ $t('owner.manage.intro_title') }}</h2>
          <p>{{ $t('owner.manage.intro_desc') }}</p>
          <button class="btn btn-primary btn-block" type="button" @click="closeIntro">{{ $t('owner.manage.understood') }}</button>
        </div>
      </div>
    </Teleport>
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

useHead({ title: () => t('owner.manage.page_title') })

const properties = ref<any[]>([])
const isLoading = ref(true)
const showIntro = ref(false)
const boostOpen = ref(false)
const boostBuilding = ref<any>(null)

function openBoost(property: any) {
  boostBuilding.value = { id: property.id, name_ar: property.name }
  boostOpen.value = true
}

onMounted(async () => {
  showIntro.value = localStorage.getItem('maskan_owner_manage_intro_seen') !== 'yes'
  await fetchOwnerProperties()
})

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

function closeIntro() {
  showIntro.value = false
  localStorage.setItem('maskan_owner_manage_intro_seen', 'yes')
}
</script>

<style scoped>
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
}

.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.section-heading h1 {
  font-size: var(--fs-2xl);
}

.manage-list {
  display: grid;
  gap: var(--space-md);
}

.manage-item,
.empty-owner {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-card);
}

.manage-item {
  display: grid;
  grid-template-columns: 220px 1fr;
  overflow: hidden;
  color: var(--color-text-primary);
  transition: box-shadow var(--transition-base), transform var(--transition-base);
}

.manage-item-link:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-3px);
  text-decoration: none;
  color: var(--color-text-primary);
}

.manage-actions {
  margin-top: var(--space-sm);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}

.view-details-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--fs-sm);
  font-weight: 800;
  color: var(--color-cta);
}

[dir="ltr"] .view-details-btn {
  flex-direction: row-reverse;
}

.manage-item img {
  width: 100%;
  height: 100%;
  min-height: 155px;
  object-fit: cover;
  background: #eaf1fb;
}

.manage-content {
  padding: var(--space-lg);
}

.manage-title-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.manage-title-row h2 {
  font-size: var(--fs-lg);
}

.manage-title-row p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.status-pill {
  height: fit-content;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  padding: 0.25rem 0.75rem;
  font-size: var(--fs-xs);
  font-weight: 800;
  white-space: nowrap;
}

.status-pill.boosted {
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.manage-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-sm);
}

.manage-metrics span {
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-align: center;
}

.empty-owner {
  margin-top: var(--space-md);
  min-height: 260px;
  display: grid;
  place-items: center;
  text-align: center;
  gap: var(--space-sm);
  padding: var(--space-xl);
}

.empty-owner p {
  color: var(--color-text-secondary);
}

.owner-intro {
  text-align: center;
  display: grid;
  justify-items: center;
  gap: var(--space-md);
}

.owner-intro p {
  color: var(--color-text-secondary);
}

.skeleton-block {
  min-height: 160px;
}

@media (max-width: 720px) {
  .section-heading,
  .manage-title-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .manage-item {
    grid-template-columns: 1fr;
  }

  .manage-item img {
    height: 180px;
  }

  .manage-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
