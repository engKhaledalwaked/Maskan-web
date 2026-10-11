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

      <section v-if="!isLoading" class="management-plan-note" :class="{ 'is-free': subscription.tierCode === 'free' }">
        <div class="management-plan-icon"><MaskanIcon name="settings" size="26px" /></div>
        <div>
          <strong>{{ $t('owner.manage.management_plan_title') }}</strong>
          <p v-if="subscription.managedUnitsLimit === -1">
            {{ $t('owner.manage.unlimited_managed_note', { count: subscription.managedUnitsCount }) }}
          </p>
          <p v-else>
            {{
              $t('owner.manage.managed_limit_note', {
                count: subscription.managedUnitsCount,
                limit: subscription.managedUnitsLimit,
              })
            }}
          </p>
          <small v-if="subscription.tierCode === 'free'">{{ $t('owner.manage.free_three_units_note') }}</small>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" @click="openUnitSelector()">
          {{ $t('owner.manage.manage_plan') }}
        </button>
      </section>

      <div v-if="isLoading" class="manage-list">
        <div v-for="i in 3" :key="i" class="manage-item skeleton-block"></div>
      </div>

      <div v-else class="manage-list">
        <article v-for="property in properties" :key="property.id" class="manage-item">
          <img class="manage-image" :src="property.image" :alt="displayText(property.name)" />
          <div class="manage-content">
            <div class="manage-title-row">
              <div class="manage-title-copy">
                <h2>{{ displayText(property.name) }}</h2>
                <p>{{ propertyLocation(property) }}</p>
              </div>
              <span
                class="status-pill"
                :class="property.featured ? ['boosted', `is-${property.boostLevel === 'pro' ? 'pro' : 'basic'}`] : []"
              >
                {{
                  property.featured
                    ? $t(`owner.manage.boosted_${property.boostLevel === 'pro' ? 'pro' : 'basic'}`)
                    : $t('owner.manage.normal')
                }}
              </span>
            </div>
            <div class="manage-metrics">
              <span class="manage-metric">
                <strong>{{ property.unitsCount }}</strong>
                <small>{{ $t('owner.manage.unit') }}</small>
              </span>
              <span class="manage-metric">
                <strong>{{ property.availableUnits }}</strong>
                <small>{{ $t('owner.home.available_short') }}</small>
              </span>
              <span class="manage-metric">
                <strong>{{ property.occupiedUnits }}</strong>
                <small>{{ $t('owner.home.occupied_short') }}</small>
              </span>
              <span class="manage-metric">
                <strong>{{ property.managedUnitsCount }}</strong>
                <small>{{ $t('owner.manage.managed_units') }}</small>
              </span>
            </div>
            <div class="manage-actions">
              <NuxtLink :to="localePath(`/owner/${property.id}`)" class="manage-units-btn">
                <MaskanIcon name="settings" mode="light" size="18px" />
                {{ $t('owner.manage.manage_property') }}
              </NuxtLink>
              <button type="button" class="btn btn-secondary btn-sm" @click="openBoost(property)">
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
        <NuxtLink :to="localePath('/owner/properties/new')" class="btn btn-primary">
          <MaskanIcon name="addHome" mode="light" size="20px" />
          {{ $t('owner.layout.add_property') }}
        </NuxtLink>
      </div>
    </div>

    <BoostModal v-model="boostOpen" :building="boostBuilding" />
    <ManagedUnitsModal v-model="unitSelectorOpen" @saved="fetchOwnerProperties" />

    <Teleport to="body">
      <div v-if="showIntro" class="modal-overlay" @click.self="closeIntro">
        <div class="modal-content owner-intro">
          <button class="modal-close" type="button" @click="closeIntro">×</button>
          <MaskanIcon name="stats" size="62px" />
          <h2>{{ $t('owner.manage.intro_title') }}</h2>
          <p>{{ $t('owner.manage.intro_desc') }}</p>
          <button class="btn btn-primary btn-block" type="button" @click="closeIntro">
            {{ $t('owner.manage.understood') }}
          </button>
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
const unitSelectorOpen = ref(false)
const subscription = reactive({ tierCode: 'free', managedUnitsCount: 0, managedUnitsLimit: 3 })

function openBoost(property: any) {
  boostBuilding.value = {
    id: property.id,
    name_ar: property.name,
    unitCount: Number(property.unitsCount || 0),
    currentBoostLevel: property.currentBoostLevel || property.boostLevel || (property.featured ? 'basic' : null),
    currentBoostExpiresAt: property.currentBoostExpiresAt || property.boostExpiresAt || null,
  }
  boostOpen.value = true
}

function openUnitSelector() {
  unitSelectorOpen.value = true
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
    if (response.success && response.data?.subscription) {
      subscription.tierCode = response.data.subscription.tierCode || 'free'
      subscription.managedUnitsCount = Number(response.data.subscription.managedUnitsCount) || 0
      subscription.managedUnitsLimit = Number(response.data.subscription.managedUnitsLimit ?? 3)
    }
  } finally {
    isLoading.value = false
  }
}

function closeIntro() {
  showIntro.value = false
  localStorage.setItem('maskan_owner_manage_intro_seen', 'yes')
}

function displayText(value: unknown, fallback = t('property.unknown')) {
  const text = typeof value === 'string' ? value.trim() : ''
  const meaningfulText = text.replace(/[?؟\uFFFD\s,،.\-–—_]/g, '')
  return !meaningfulText || text.includes('\uFFFD') ? fallback : text
}

function propertyLocation(property: any) {
  const location = [displayText(property.city, ''), displayText(property.address, '')].filter(Boolean)

  return location.length ? location.join(' - ') : t('property.unknown')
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
  grid-template-columns: clamp(180px, 22vw, 240px) minmax(0, 1fr);
  overflow: hidden;
  color: var(--color-text-primary);
  transition:
    box-shadow var(--transition-base),
    transform var(--transition-base);
}

.manage-item:hover {
  box-shadow: var(--shadow-card-hover);
  transform: translateY(-3px);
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

.manage-units-btn {
  border: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  padding: 0.55rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--color-cta);
  color: #fff;
  font-size: var(--fs-sm);
  font-weight: 800;
}

.manage-units-btn:hover {
  color: #fff;
  background: var(--color-cta-hover);
}

.management-plan-note {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
  padding: var(--space-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.management-plan-note.is-free {
  border-color: rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.06);
}
.management-plan-icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.management-plan-note strong {
  color: var(--color-text-primary);
}
.management-plan-note p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.management-plan-note small {
  color: var(--color-warning);
  font-weight: 700;
}

.manage-item > .manage-image {
  width: 100%;
  height: 100%;
  min-height: 172px;
  object-fit: cover;
  background: #eaf1fb;
}

.manage-content {
  padding: var(--space-lg);
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.manage-title-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.manage-title-row h2 {
  font-size: var(--fs-lg);
  line-height: 1.35;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

.manage-title-row p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

.manage-title-copy {
  min-width: 0;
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

.status-pill.boosted.is-pro {
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #92400e;
  background: linear-gradient(135deg, rgba(252, 211, 77, 0.34), rgba(245, 158, 11, 0.18));
}

[data-theme='dark'] .status-pill.boosted.is-basic {
  color: #ff8a5c;
  background: rgba(255, 107, 53, 0.16);
}

[data-theme='dark'] .status-pill.boosted.is-pro {
  border-color: rgba(251, 191, 36, 0.36);
  color: #fcd34d;
  background: rgba(245, 158, 11, 0.14);
}

.manage-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-sm);
}

.manage-metric {
  min-width: 0;
  display: grid;
  gap: 2px;
  padding: var(--space-sm) var(--space-xs);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  text-align: center;
}

.manage-metric strong {
  color: var(--color-text-primary);
  font-size: var(--fs-md);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.manage-metric small {
  overflow: hidden;
  font-size: var(--fs-xs);
  font-weight: 800;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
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

  .management-plan-note {
    grid-template-columns: auto 1fr;
  }
  .management-plan-note .btn {
    grid-column: 1 / -1;
    width: 100%;
  }

  .manage-item {
    grid-template-columns: 1fr;
  }

  .manage-item > .manage-image {
    height: 180px;
    min-height: 0;
  }

  .manage-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
