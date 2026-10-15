<template>
  <div class="owner-page">
    <div class="container">
      <div class="section-heading">
        <div>
          <p class="owner-kicker">{{ $t('owner.manage.kicker') }}</p>
          <h1>{{ $t('owner.manage.title') }}</h1>
          <p class="section-subtitle">{{ $t('owner.manage.subtitle') }}</p>
        </div>
        <button type="button" class="btn btn-primary" @click="addOpen = true">
          <MaskanIcon name="addHome" mode="light" size="20px" />
          {{ $t('owner.plan_add.button') }}
        </button>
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
        <button type="button" class="btn btn-secondary btn-sm" @click="unitSelectorOpen = true">
          {{ $t('owner.manage.manage_plan') }}
        </button>
      </section>

      <p v-if="actionMessage" class="action-message" :class="{ 'is-error': actionIsError }" role="status">
        {{ actionMessage }}
      </p>

      <div v-if="isLoading" class="manage-list">
        <div v-for="i in 3" :key="i" class="manage-skeleton skeleton-block"></div>
      </div>

      <div v-else-if="loadFailed" class="empty-section" role="alert">
        <p>{{ $t('owner.home.properties_load_error') }}</p>
        <button type="button" class="btn btn-secondary btn-sm" @click="load">{{ $t('common.retry') }}</button>
      </div>

      <template v-else>
        <section class="plan-section" aria-labelledby="maskan-managed-title">
          <h2 id="maskan-managed-title">{{ $t('owner.manage.maskan_section') }}</h2>
          <div v-if="managedListings.length" class="manage-list">
            <OwnerPropertyCard
              v-for="property in managedListings"
              :key="property.id"
              :image="property.image"
              :title="displayText(property.name)"
              :subtitle="propertyLocation(property)"
              :metrics="[
                { label: $t('owner.manage.managed_units'), value: property.managedUnitsCount },
                { label: $t('owner.manage.unit'), value: property.unitsCount },
                { label: $t('owner.home.occupied_short'), value: property.occupiedUnits },
                { label: $t('owner.home.available_short'), value: property.availableUnits },
              ]"
            >
              <template #actions>
                <NuxtLink :to="localePath(`/owner/${property.id}`)" class="manage-units-btn">
                  <MaskanIcon name="settings" mode="light" size="18px" />
                  {{ $t('owner.manage.manage_property') }}
                </NuxtLink>
              </template>
            </OwnerPropertyCard>
          </div>
          <div v-else class="empty-section">
            <p>{{ $t('owner.manage.maskan_empty') }}</p>
            <button type="button" class="btn btn-secondary btn-sm" @click="unitSelectorOpen = true">
              {{ $t('owner.manage.manage_plan') }}
            </button>
          </div>
        </section>

        <section class="plan-section" aria-labelledby="external-managed-title">
          <h2 id="external-managed-title">{{ $t('owner.manage.external_section') }}</h2>
          <div v-if="externalProperties.length" class="manage-list">
            <ExternalPropertyCard
              v-for="property in externalProperties"
              :key="property.id"
              :property="property"
              :busy="busyId === property.id"
              @publish="publishExternal"
              @remove="removeTarget = property"
            />
          </div>
          <div v-else class="empty-section">
            <p>{{ $t('owner.manage.external_empty') }}</p>
            <button type="button" class="btn btn-secondary btn-sm" @click="addOpen = true">
              {{ $t('owner.plan_add.button') }}
            </button>
          </div>
        </section>
      </template>
    </div>

    <AddToPlanModal v-model="addOpen" @from-listing="unitSelectorOpen = true" @added="load" />
    <ManagedUnitsModal v-model="unitSelectorOpen" @saved="load" />

    <Teleport to="body">
      <div
        v-if="removeTarget"
        class="modal-overlay"
        @click.self="removeTarget = null"
        @keydown.esc="removeTarget = null"
      >
        <section
          class="modal-content confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="remove-title"
        >
          <h2 id="remove-title">{{ $t('owner.external.remove_title') }}</h2>
          <p>{{ $t('owner.external.remove_desc', { name: removeTarget.title }) }}</p>
          <div class="dialog-actions">
            <button
              type="button"
              autofocus
              class="btn btn-ghost"
              :disabled="busyId !== null"
              @click="removeTarget = null"
            >
              {{ $t('common.cancel') }}
            </button>
            <button type="button" class="btn btn-danger" :disabled="busyId !== null" @click="confirmRemove">
              {{ $t('owner.external.remove') }}
            </button>
          </div>
        </section>
      </div>

      <div v-if="showIntro" class="modal-overlay" @click.self="closeIntro" @keydown.esc="closeIntro">
        <div class="modal-content owner-intro" role="dialog" aria-modal="true" aria-labelledby="manage-intro-title">
          <button class="modal-close" type="button" autofocus :aria-label="$t('common.close')" @click="closeIntro">
            ×
          </button>
          <MaskanIcon name="stats" size="62px" />
          <h2 id="manage-intro-title">{{ $t('owner.manage.intro_title') }}</h2>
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
import type { ExternalProperty } from '~/components/owner/ExternalPropertyCard.vue'

definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const localePath = useLocalePath()
const { t } = useI18n()
const { getAuthHeaders } = useAuth()

useHead({ title: () => t('owner.manage.page_title') })

const properties = ref<any[]>([])
const externalProperties = ref<ExternalProperty[]>([])
const isLoading = ref(true)
const loadFailed = ref(false)
const showIntro = ref(false)
const addOpen = ref(false)
const unitSelectorOpen = ref(false)
const removeTarget = ref<ExternalProperty | null>(null)
const busyId = ref<string | null>(null)
const actionMessage = ref('')
const actionIsError = ref(false)
const subscription = reactive({ tierCode: 'free', managedUnitsCount: 0, managedUnitsLimit: 3 })

const managedListings = computed(() => properties.value.filter((property) => property.managedUnitsCount > 0))

onMounted(async () => {
  showIntro.value = localStorage.getItem('maskan_owner_manage_intro_seen') !== 'yes'
  await load()
})

async function load() {
  isLoading.value = true
  loadFailed.value = false
  try {
    const headers = await getAuthHeaders()
    const [propertiesResponse, externalResponse] = await Promise.all([
      $fetch<any>('/api/owner/properties', { headers }),
      $fetch<any>('/api/owner/external-properties', { headers }),
    ])
    loadFailed.value = !propertiesResponse.success || !externalResponse.success
    properties.value = propertiesResponse.success ? propertiesResponse.data.properties : []
    externalProperties.value = externalResponse.success ? externalResponse.data.properties : []
    if (propertiesResponse.success && propertiesResponse.data?.subscription) {
      subscription.tierCode = propertiesResponse.data.subscription.tierCode || 'free'
      subscription.managedUnitsCount = Number(propertiesResponse.data.subscription.managedUnitsCount) || 0
      subscription.managedUnitsLimit = Number(propertiesResponse.data.subscription.managedUnitsLimit ?? 3)
    }
  } catch {
    loadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

function showAction(message: string, isError = false) {
  actionMessage.value = message
  actionIsError.value = isError
}

async function publishExternal(property: ExternalProperty) {
  busyId.value = property.id
  try {
    const response = await $fetch<any>(`/api/owner/external-properties/${property.id}/publish`, {
      method: 'POST',
      headers: await getAuthHeaders(),
    })
    if (!response.success) {
      showAction(response.error?.message || t('owner.plan_add.failed'), true)
      return
    }
    showAction(response.message || t('owner.external.published'))
    await load()
  } catch (error: any) {
    showAction(error?.data?.error?.message || t('owner.plan_add.failed'), true)
  } finally {
    busyId.value = null
  }
}

async function confirmRemove() {
  if (!removeTarget.value) return
  busyId.value = removeTarget.value.id
  try {
    const response = await $fetch<any>(`/api/owner/external-properties/${removeTarget.value.id}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })
    if (!response.success) {
      showAction(response.error?.message || t('owner.plan_add.failed'), true)
      return
    }
    showAction(response.message || t('owner.external.removed'))
    removeTarget.value = null
    await load()
  } catch (error: any) {
    showAction(error?.data?.error?.message || t('owner.plan_add.failed'), true)
    removeTarget.value = null
  } finally {
    busyId.value = null
  }
}

function closeIntro() {
  showIntro.value = false
  localStorage.setItem('maskan_owner_manage_intro_seen', 'yes')
}

function displayText(value: unknown, fallback = t('property.unknown')) {
  const text = typeof value === 'string' ? value.trim() : ''
  const meaningfulText = text.replace(/[?؟�\s,،.\-–—_]/g, '')
  return !meaningfulText || text.includes('�') ? fallback : text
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
.section-heading h1 {
  font-size: var(--fs-2xl);
}
.section-subtitle {
  margin-top: 4px;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.plan-section {
  margin-bottom: var(--space-2xl);
}
.plan-section h2 {
  margin-bottom: var(--space-md);
  font-size: var(--fs-lg);
}
.manage-list {
  display: grid;
  gap: var(--space-md);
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
.empty-section {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding: var(--space-lg);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
}
.empty-section p {
  margin: 0;
}
.action-message {
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
  font-weight: 700;
}
.action-message.is-error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}
.confirm-dialog {
  display: grid;
  gap: var(--space-sm);
}
.confirm-dialog p {
  color: var(--color-text-secondary);
  line-height: 1.7;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
}
.btn-danger {
  background: var(--color-error);
  color: #fff;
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
.manage-skeleton {
  min-height: 160px;
  border-radius: var(--radius-md);
}
@media (max-width: 720px) {
  .section-heading {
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
}
</style>
