<template>
  <Teleport to="body">
    <div v-if="modelValue" class="selector-overlay" @click.self="close">
      <section
        class="selector-modal"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('owner.management_selector.title')"
      >
        <header class="selector-head">
          <div>
            <p class="selector-kicker">{{ $t('owner.management_selector.kicker') }}</p>
            <h2>{{ $t('owner.management_selector.title') }}</h2>
            <p v-if="limit === -1">
              {{ $t('owner.management_selector.usage_unlimited', { count: selectedIds.size }) }}
            </p>
            <p v-else>{{ $t('owner.management_selector.usage', { count: selectedIds.size, limit }) }}</p>
          </div>
          <button type="button" class="selector-close" :aria-label="$t('common.close')" @click="close">×</button>
        </header>

        <div v-if="loading" class="selector-state">{{ $t('common.loading') }}</div>
        <div v-else-if="!properties.length" class="selector-state">
          {{ $t('owner.management_selector.no_properties') }}
        </div>

        <div v-else class="property-accordions">
          <p v-if="!managementStorageAvailable" class="selector-warning">
            {{ $t('owner.management_selector.storage_unavailable') }}
          </p>
          <p v-else-if="activeChangeRequest" class="selector-request-notice">
            <MaskanIcon name="support" size="20px" />
            <span>
              <strong>{{ $t('owner.management_selector.request_pending_title') }}</strong>
              {{ $t(`owner.management_selector.request_status_${activeChangeRequest.status}`) }}
            </span>
          </p>
          <p v-else-if="selectionLocked && !requestingChange" class="selector-locked-notice">
            <MaskanIcon name="shield" size="20px" />
            <span>{{ $t('owner.management_selector.locked_notice') }}</span>
          </p>
          <p v-else-if="requestingChange" class="selector-change-notice">
            <MaskanIcon name="support" size="20px" />
            <span>{{ $t('owner.management_selector.change_request_notice') }}</span>
          </p>
          <article v-for="property in properties" :key="property.id" class="property-accordion">
            <button type="button" class="property-toggle" @click="toggleProperty(property.id)">
              <img :src="property.image" :alt="property.name" />
              <span class="property-copy">
                <strong>{{ property.name || $t('owner.home.unnamed_property') }}</strong>
                <small>{{ property.city || property.address || $t('owner.home.location_not_set') }}</small>
              </span>
              <span class="property-count">
                {{ $t('owner.management_selector.units_count', { count: property.units.length }) }}
                · {{ $t('owner.management_selector.selected_count', { count: selectedInProperty(property) }) }}
              </span>
              <span class="chevron" :class="{ open: openProperties.has(property.id) }">⌄</span>
            </button>

            <div v-if="openProperties.has(property.id)" class="units-list">
              <label
                v-for="unit in property.units"
                :key="unit.id"
                class="unit-option"
                :class="{ selected: selectedIds.has(unit.id), disabled: selectionDisabled(unit.id) }"
              >
                <input
                  type="checkbox"
                  :checked="selectedIds.has(unit.id)"
                  :disabled="selectionDisabled(unit.id)"
                  @change="toggleUnit(unit.id)"
                />
                <span class="unit-check"><MaskanIcon v-if="selectedIds.has(unit.id)" name="check" size="16px" /></span>
                <span class="unit-copy">
                  <strong>{{
                    unit.unitNumber
                      ? $t('owner.property_detail.unit_name', { number: unit.unitNumber })
                      : $t('owner.property_detail.unit_without_number')
                  }}</strong>
                  <small
                    >{{ $t(`owner.property_detail.status_${unit.status}`) }} ·
                    {{
                      $t('owner.management_selector.rooms', { bedrooms: unit.bedrooms, bathrooms: unit.bathrooms })
                    }}</small
                  >
                </span>
              </label>
              <p v-if="!property.units.length" class="no-units">{{ $t('owner.management_selector.no_units') }}</p>
            </div>
          </article>
        </div>

        <p v-if="errorMessage" class="selector-error">{{ errorMessage }}</p>

        <div v-if="requestingChange" class="change-reason">
          <label for="managed-change-reason">{{ $t('owner.management_selector.change_reason_label') }}</label>
          <textarea
            id="managed-change-reason"
            v-model="changeReason"
            maxlength="2000"
            :placeholder="$t('owner.management_selector.change_reason_placeholder')"
          />
          <small>{{ changeReason.length }} / 2000</small>
        </div>

        <div v-if="confirming" class="final-confirmation">
          <MaskanIcon name="shield" size="30px" />
          <div>
            <strong>{{ $t('owner.management_selector.confirm_title') }}</strong>
            <p>{{ $t('owner.management_selector.confirm_desc') }}</p>
          </div>
        </div>

        <footer class="selector-actions">
          <template v-if="activeChangeRequest">
            <button type="button" class="btn btn-primary" @click="close">{{ $t('common.close') }}</button>
          </template>
          <template v-else-if="requestingChange">
            <button type="button" class="btn btn-ghost" :disabled="saving" @click="cancelChangeRequest">
              {{ $t('common.cancel') }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="saving || changeReason.trim().length < 10 || !selectionChanged"
              @click="submitChangeRequest"
            >
              {{ saving ? $t('common.loading') : $t('owner.management_selector.submit_change_request') }}
            </button>
          </template>
          <template v-else-if="confirming">
            <button type="button" class="btn btn-ghost" :disabled="saving" @click="confirming = false">
              {{ $t('common.back') }}
            </button>
            <button type="button" class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? $t('common.loading') : $t('owner.management_selector.confirm_action') }}
            </button>
          </template>
          <template v-else>
            <button type="button" class="btn btn-ghost" @click="close">
              {{ selectionLocked ? $t('common.close') : $t('common.cancel') }}
            </button>
            <button
              v-if="!selectionLocked"
              type="button"
              class="btn btn-primary"
              :disabled="saving || loading || !managementStorageAvailable || selectedIds.size === 0"
              @click="requestConfirmation"
            >
              {{ $t('owner.management_selector.finalize_selection') }}
            </button>
            <button
              v-else
              type="button"
              class="btn btn-primary"
              :disabled="loading || !managementStorageAvailable"
              @click="startChangeRequest"
            >
              {{ $t('owner.management_selector.request_change') }}
            </button>
          </template>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{ modelValue: boolean; initialPropertyId?: string | null }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean]; saved: [] }>()

const { getAuthHeaders } = useAuth()
const { t } = useI18n()
const properties = ref<any[]>([])
const selectedIds = ref(new Set<string>())
const openProperties = ref(new Set<string>())
const limit = ref(3)
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const managementStorageAvailable = ref(true)
const selectionLocked = ref(false)
const confirming = ref(false)
const requestingChange = ref(false)
const changeReason = ref('')
const activeChangeRequest = ref<any>(null)
const originalSelectedIds = ref(new Set<string>())

const selectionChanged = computed(() => {
  if (selectedIds.value.size !== originalSelectedIds.value.size) return true
  return [...selectedIds.value].some((id) => !originalSelectedIds.value.has(id))
})

watch(
  () => props.modelValue,
  (open) => {
    if (open) load()
  },
)

async function load() {
  loading.value = true
  errorMessage.value = ''
  confirming.value = false
  requestingChange.value = false
  changeReason.value = ''
  try {
    const response = await $fetch<any>('/api/owner/management-options', { headers: await getAuthHeaders() })
    if (!response.success) throw new Error(response.error?.message)
    properties.value = response.data?.properties || []
    managementStorageAvailable.value = response.data?.managementStorageAvailable !== false
    selectionLocked.value = Boolean(response.data?.subscription?.selectionLocked)
    activeChangeRequest.value = response.data?.activeChangeRequest || null
    limit.value = Number(
      response.data?.subscription?.unitSelectionLimit ?? response.data?.subscription?.managedUnitsLimit ?? 3,
    )
    selectedIds.value = new Set(
      properties.value.flatMap((property) =>
        property.units.filter((unit: any) => unit.managed).map((unit: any) => unit.id),
      ),
    )
    originalSelectedIds.value = new Set(selectedIds.value)
    const preferred =
      props.initialPropertyId && properties.value.some((property) => property.id === props.initialPropertyId)
        ? props.initialPropertyId
        : properties.value[0]?.id
    openProperties.value = preferred ? new Set([preferred]) : new Set()
  } catch (error: any) {
    errorMessage.value = error?.data?.error?.message || t('owner.management_selector.load_failed')
  } finally {
    loading.value = false
  }
}

function toggleProperty(id: string) {
  const next = new Set(openProperties.value)
  next.has(id) ? next.delete(id) : next.add(id)
  openProperties.value = next
}

function toggleUnit(id: string) {
  if (selectionLocked.value && !requestingChange.value) return
  const next = new Set(selectedIds.value)
  next.has(id) ? next.delete(id) : next.add(id)
  selectedIds.value = next
}

function selectionDisabled(id: string) {
  if (!managementStorageAvailable.value || (selectionLocked.value && !requestingChange.value)) return true
  return !selectedIds.value.has(id) && limit.value !== -1 && selectedIds.value.size >= limit.value
}

function startChangeRequest() {
  requestingChange.value = true
  changeReason.value = ''
  errorMessage.value = ''
}

function cancelChangeRequest() {
  requestingChange.value = false
  changeReason.value = ''
  selectedIds.value = new Set(originalSelectedIds.value)
  errorMessage.value = ''
}

async function submitChangeRequest() {
  if (!selectionChanged.value || changeReason.value.trim().length < 10) return
  saving.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/owner/management-change-request', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { unitIds: [...selectedIds.value], reason: changeReason.value.trim() },
    })
    if (!response.success) throw new Error(response.error?.message)
    emit('saved')
    close()
  } catch (error: any) {
    errorMessage.value =
      error?.data?.error?.message || error?.message || t('owner.management_selector.change_request_failed')
  } finally {
    saving.value = false
  }
}

function selectedInProperty(property: any) {
  return property.units.filter((unit: any) => selectedIds.value.has(unit.id)).length
}

async function save() {
  if (!managementStorageAvailable.value || selectionLocked.value || selectedIds.value.size === 0) return
  saving.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/owner/management-selection', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { unitIds: [...selectedIds.value] },
    })
    if (!response.success) throw new Error(response.error?.message)
    emit('saved')
    close()
  } catch (error: any) {
    errorMessage.value = error?.data?.error?.message || error?.message || t('owner.management_selector.save_failed')
  } finally {
    saving.value = false
  }
}

function requestConfirmation() {
  if (!managementStorageAvailable.value || selectionLocked.value || selectedIds.value.size === 0) return
  errorMessage.value = ''
  confirming.value = true
}

function close() {
  confirming.value = false
  requestingChange.value = false
  changeReason.value = ''
  emit('update:modelValue', false)
}
</script>

<style scoped>
.selector-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: var(--space-md);
  background: rgba(15, 23, 42, 0.68);
  backdrop-filter: blur(5px);
}
.selector-modal {
  width: min(760px, 100%);
  max-height: min(86vh, 820px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
}
.selector-head {
  display: flex;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-lg);
  border-bottom: 1px solid var(--color-border-light);
}
.selector-head h2 {
  margin: 0.15rem 0;
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
}
.selector-head p:not(.selector-kicker) {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.selector-kicker {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.selector-close {
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  border: 0;
  border-radius: 50%;
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-size: 1.5rem;
}
.property-accordions {
  min-height: 180px;
  padding: var(--space-md);
  overflow-y: auto;
}
.property-accordion {
  margin-bottom: var(--space-sm);
  overflow: hidden;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
}
.property-toggle {
  width: 100%;
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) auto auto;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm);
  border: 0;
  background: var(--color-surface);
  color: var(--color-text-primary);
  text-align: start;
}
.property-toggle img {
  width: 58px;
  height: 52px;
  border-radius: var(--radius-md);
  object-fit: cover;
}
.property-copy {
  min-width: 0;
  display: grid;
}
.property-copy strong,
.property-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.property-copy small,
.property-count {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.property-count {
  white-space: nowrap;
}
.chevron {
  font-size: 1.35rem;
  transition: transform var(--transition-base);
}
.chevron.open {
  transform: rotate(180deg);
}
.units-list {
  display: grid;
  gap: var(--space-xs);
  padding: var(--space-sm);
  border-top: 1px solid var(--color-border-light);
  background: var(--color-bg);
}
.unit-option {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-surface);
  cursor: pointer;
}
.unit-option.selected {
  border-color: var(--color-cta);
  background: color-mix(in srgb, var(--color-cta) 7%, var(--color-surface));
}
.unit-option.disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
.unit-option input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.unit-check {
  width: 24px;
  height: 24px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border: 2px solid var(--color-border);
  border-radius: 7px;
  color: #fff;
}
.selected .unit-check {
  border-color: var(--color-cta);
  background: var(--color-cta);
}
.unit-copy {
  display: grid;
}
.unit-copy small,
.no-units {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.selector-state {
  min-height: 220px;
  display: grid;
  place-items: center;
  color: var(--color-text-secondary);
}
.selector-error {
  margin: 0 var(--space-lg);
  padding: var(--space-sm);
  border-radius: var(--radius-md);
  background: rgba(220, 38, 38, 0.08);
  color: var(--color-danger);
  font-size: var(--fs-sm);
}
.selector-warning {
  margin: 0 0 var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.08);
  color: var(--color-warning);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.selector-locked-notice {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin: 0 0 var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: var(--radius-md);
  background: rgba(16, 185, 129, 0.08);
  color: var(--color-success);
  font-size: var(--fs-sm);
  font-weight: 700;
  line-height: 1.6;
}
.selector-request-notice,
.selector-change-notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  margin: 0 0 var(--space-sm);
  padding: var(--space-sm);
  border: 1px solid rgba(59, 130, 246, 0.28);
  border-radius: var(--radius-md);
  background: rgba(59, 130, 246, 0.07);
  color: #1d4ed8;
  font-size: var(--fs-sm);
  line-height: 1.7;
}
.selector-request-notice span {
  display: grid;
  gap: 2px;
}
.selector-request-notice strong {
  color: var(--color-text-primary);
}
.selector-change-notice {
  border-color: rgba(245, 158, 11, 0.3);
  background: rgba(245, 158, 11, 0.08);
  color: var(--color-warning);
}
.change-reason {
  display: grid;
  gap: var(--space-xs);
  margin: 0 var(--space-lg) var(--space-sm);
}
.change-reason label {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.change-reason textarea {
  width: 100%;
  min-height: 90px;
  resize: vertical;
  padding: var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  font: inherit;
  color: var(--color-text-primary);
}
.change-reason textarea:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(11, 43, 86, 0.08);
}
.change-reason small {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
  text-align: end;
}
.final-confirmation {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  margin: 0 var(--space-lg);
  padding: var(--space-md);
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-radius: var(--radius-md);
  background: rgba(245, 158, 11, 0.08);
  color: var(--color-warning);
}
.final-confirmation div {
  display: grid;
  gap: 3px;
}
.final-confirmation p {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.65;
}
.selector-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  border-top: 1px solid var(--color-border-light);
}
@media (max-width: 600px) {
  .selector-overlay {
    padding: 0;
    align-items: end;
  }
  .selector-modal {
    max-height: 92vh;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }
  .property-toggle {
    grid-template-columns: 48px minmax(0, 1fr) auto;
  }
  .property-toggle img {
    width: 48px;
    height: 46px;
  }
  .property-count {
    grid-column: 2;
  }
  .chevron {
    grid-column: 3;
    grid-row: 1 / span 2;
  }
}
</style>
