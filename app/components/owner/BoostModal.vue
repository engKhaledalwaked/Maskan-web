<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div v-if="modelValue" class="boost-overlay" role="dialog" aria-modal="true" @click.self="close">
        <div class="boost-card">
          <button type="button" class="boost-close" :aria-label="$t('common.close')" @click="close">✕</button>

          <header class="boost-head">
            <div class="boost-icon">
              <MaskanIcon name="stats" size="32px" />
            </div>
            <h2>{{ $t('boost.title') }}</h2>
            <p>{{ $t('boost.subtitle', { name: building?.name_ar || '' }) }}</p>
          </header>

          <div v-if="currentBoostLevel" class="current-boost" :class="`is-${currentBoostLevel}`">
            <MaskanIcon name="review" size="18px" />
            <span>
              <strong>{{ $t(`boost.current_${currentBoostLevel}`) }}</strong>
              <small v-if="currentBoostExpiresAt">
                {{ $t('boost.current_until', { date: formattedCurrentExpiry }) }}
              </small>
            </span>
          </div>

          <div v-if="isLoading" class="state-message">{{ $t('common.loading') }}</div>

          <template v-else>
            <p class="boost-unit-context">
              {{ $t('boost.priced_for_units', { count: pricingUnitCount }) }}
            </p>

            <section class="boost-step" aria-labelledby="boost-level-title">
              <div class="boost-step-heading">
                <span>1</span>
                <strong id="boost-level-title">{{ $t('boost.choose_level') }}</strong>
              </div>

              <div class="boost-levels">
                <button
                  v-for="level in levels"
                  :key="level"
                  type="button"
                  class="boost-level"
                  :class="[`is-${level}`, { active: selectedLevel === level }]"
                  :aria-pressed="selectedLevel === level"
                  :disabled="currentBoostLevel === 'pro' && level === 'basic'"
                  :title="
                    currentBoostLevel === 'pro' && level === 'basic'
                      ? $t('boost.basic_unavailable_while_pro')
                      : undefined
                  "
                  @click="selectedLevel = level"
                >
                  <span class="boost-level-topline">
                    <strong>{{ $t(`boost.level_${level}`) }}</strong>
                    <em>{{ $t(`boost.level_${level}_tag`) }}</em>
                  </span>
                  <span class="boost-level-price">{{ formatPrice(levelPrice(level)) }}</span>
                  <span class="boost-level-duration">
                    {{ $t('boost.for_selected_duration', { n: selected?.duration_days || 0 }) }}
                  </span>
                  <ul>
                    <li v-for="benefit in levelBenefits[level]" :key="benefit">
                      <MaskanIcon name="check" size="15px" />
                      {{ $t(benefit) }}
                    </li>
                  </ul>
                </button>
              </div>
            </section>

            <section class="boost-step" aria-labelledby="boost-duration-title">
              <div class="boost-step-heading">
                <span>2</span>
                <strong id="boost-duration-title">{{ $t('boost.choose_duration') }}</strong>
              </div>

              <div class="boost-options">
                <button
                  v-for="pkg in packages"
                  :key="pkg.id"
                  type="button"
                  class="boost-option"
                  :class="{ active: selected?.id === pkg.id }"
                  :aria-pressed="selected?.id === pkg.id"
                  @click="selected = pkg"
                >
                  <strong>{{ $t('boost.duration_days', { n: pkg.duration_days }) }}</strong>
                  <span>{{ formatPrice(packagePrice(pkg, selectedLevel)) }}</span>
                </button>
              </div>
            </section>

            <div v-if="selected" class="boost-total">
              <span>
                <small>{{ $t('boost.selected_total') }}</small>
                <strong
                  >{{ $t(`boost.level_${selectedLevel}`) }} ·
                  {{ $t('boost.duration_days', { n: selected.duration_days }) }}</strong
                >
              </span>
              <strong>{{ formatPrice(packagePrice(selected, selectedLevel)) }}</strong>
            </div>
          </template>

          <p class="boost-separate-hint">
            <MaskanIcon name="shield" size="16px" /> {{ $t('subscription.boost_not_included_desc') }}
          </p>

          <p v-if="errorMessage" class="status-message error">{{ errorMessage }}</p>

          <button class="btn btn-primary btn-block btn-lg" :disabled="!selected || busy || isLoading" @click="purchase">
            {{ busy ? $t('common.loading') : $t('boost.purchase') }}
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
  <CliqPaymentDialog :request="cliqRequest" @close="cliqRequest = null" />
</template>

<script setup lang="ts">
import type { BoostLevel } from '~/types'
import type { CliqPaymentRequest } from '~/components/owner/CliqPaymentDialog.vue'

interface Building {
  id: string
  name_ar: string
  unitCount: number
  currentBoostLevel?: BoostLevel | null
  currentBoostExpiresAt?: string | null
}

interface BoostPackage {
  id: string
  duration_days: number
  basic_price_jod: number | string
  pro_price_jod: number | string
  price_jod?: number | string
}

const props = defineProps<{
  modelValue: boolean
  building: Building | null
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const { t } = useI18n()
const { formatPrice, formatDate } = useUtils()
const { getAuthHeaders } = useAuth()

const levels: BoostLevel[] = ['basic', 'pro']
const levelBenefits: Record<BoostLevel, string[]> = {
  basic: ['boost.basic_benefit_priority', 'boost.basic_benefit_badge', 'boost.basic_benefit_featured_section'],
  pro: ['boost.pro_benefit_top_priority', 'boost.pro_benefit_home_section', 'boost.pro_benefit_badge'],
}

const packages = ref<BoostPackage[]>([])
const selected = ref<BoostPackage | null>(null)
const selectedLevel = ref<BoostLevel>('basic')
const serverUnitCount = ref<number | null>(null)
const serverCurrentBoostLevel = ref<BoostLevel | null>(null)
const serverCurrentBoostExpiresAt = ref<string | null>(null)
const hasLoadedCurrentBoost = ref(false)
const isLoading = ref(false)
const busy = ref(false)
const errorMessage = ref('')
const cliqRequest = ref<CliqPaymentRequest | null>(null)

const pricingUnitCount = computed(() => serverUnitCount.value ?? Number(props.building?.unitCount || 0))
const currentBoostLevel = computed<BoostLevel | null>(() => {
  if (hasLoadedCurrentBoost.value) return serverCurrentBoostLevel.value
  const level = props.building?.currentBoostLevel
  return level === 'pro' || level === 'basic' ? level : null
})
const currentBoostExpiresAt = computed(() =>
  hasLoadedCurrentBoost.value ? serverCurrentBoostExpiresAt.value : props.building?.currentBoostExpiresAt || null,
)
const formattedCurrentExpiry = computed(() => {
  if (!currentBoostExpiresAt.value) return ''
  return formatDate(currentBoostExpiresAt.value, { year: 'numeric', month: 'long', day: 'numeric' })
})

function packagePrice(pkg: BoostPackage | null, level: BoostLevel): number {
  if (!pkg) return 0
  const directPrice = level === 'pro' ? pkg.pro_price_jod : pkg.basic_price_jod
  const parsed = Number(directPrice)
  if (Number.isFinite(parsed)) return parsed

  const legacyPrice = Number(pkg.price_jod || 0)
  return level === 'pro' ? legacyPrice * 2 : legacyPrice
}

function levelPrice(level: BoostLevel): number {
  return packagePrice(selected.value, level)
}

async function load() {
  if (!props.building) return
  isLoading.value = true
  errorMessage.value = ''
  packages.value = []
  selected.value = null
  hasLoadedCurrentBoost.value = false
  serverCurrentBoostLevel.value = null
  serverCurrentBoostExpiresAt.value = null
  selectedLevel.value = currentBoostLevel.value === 'pro' ? 'pro' : 'basic'

  try {
    const response = await $fetch<any>('/api/boost-packages', {
      headers: await getAuthHeaders(),
      query: { buildingId: props.building.id },
    })
    if (response.success) {
      packages.value = response.data?.packages || []
      serverUnitCount.value = Number.isFinite(Number(response.data?.unitCount)) ? Number(response.data.unitCount) : null
      const currentLevel = response.data?.currentBoost?.level
      serverCurrentBoostLevel.value = currentLevel === 'pro' || currentLevel === 'basic' ? currentLevel : null
      serverCurrentBoostExpiresAt.value = serverCurrentBoostLevel.value
        ? response.data?.currentBoost?.expiresAt || null
        : null
      hasLoadedCurrentBoost.value = true
      selectedLevel.value = serverCurrentBoostLevel.value === 'pro' ? 'pro' : 'basic'
      selected.value = packages.value[0] || null
      return
    }
    errorMessage.value = response.error?.message || t('boost.load_failed')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('boost.load_failed')
  } finally {
    isLoading.value = false
  }
}

function close() {
  if (busy.value) return
  emit('update:modelValue', false)
}

async function purchase() {
  if (!selected.value || !props.building) return
  busy.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/payments/initiate', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        purpose: 'boost',
        buildingId: props.building.id,
        packageId: selected.value.id,
        boostLevel: selectedLevel.value,
      },
    })
    if (response.success && response.data?.method === 'cliq') {
      cliqRequest.value = response.data
      return
    }
    if (response.success && response.data?.paymentUrl) {
      window.location.href = response.data.paymentUrl
      return
    }
    errorMessage.value = response.error?.message || t('boost.purchase_failed')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('boost.purchase_failed')
  } finally {
    busy.value = false
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) load()
    if (!open) errorMessage.value = ''
  },
)
</script>

<style scoped>
.boost-overlay {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: var(--space-md);
  background: rgba(11, 43, 86, 0.58);
  backdrop-filter: blur(4px);
}

.boost-card {
  position: relative;
  width: 100%;
  max-width: 720px;
  max-height: min(92vh, 860px);
  overflow-y: auto;
  padding: var(--space-xl);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
}

.boost-close {
  position: absolute;
  top: var(--space-md);
  inset-inline-end: var(--space-md);
  z-index: 1;
  color: var(--color-text-tertiary);
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 1.25rem;
}

.boost-head {
  text-align: center;
  margin-bottom: var(--space-md);
}
.boost-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin: 0 auto var(--space-sm);
  border-radius: 50%;
  color: var(--color-cta);
  background: var(--color-cta-light);
}
.boost-head h2 {
  margin: 0 0 var(--space-xs);
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
}
.boost-head p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.state-message {
  padding: var(--space-xl);
  color: var(--color-text-secondary);
  text-align: center;
}

.current-boost {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border: 1px solid rgba(255, 107, 53, 0.28);
  border-radius: var(--radius-md);
  color: var(--color-cta);
  background: var(--color-cta-light);
}
.current-boost.is-pro {
  border-color: rgba(245, 158, 11, 0.38);
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}
.current-boost span {
  display: grid;
}
.current-boost small {
  color: var(--color-text-secondary);
}

.boost-unit-context {
  margin: 0 0 var(--space-md);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  text-align: center;
}

.boost-step {
  margin-bottom: var(--space-md);
}
.boost-step-heading {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin-bottom: var(--space-sm);
  color: var(--color-text-primary);
}
.boost-step-heading > span {
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: #fff;
  background: var(--color-primary);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.boost-levels {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
}
.boost-level {
  position: relative;
  display: grid;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  background: var(--color-bg);
  text-align: start;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background var(--transition-fast),
    transform var(--transition-fast);
}
.boost-level:hover {
  border-color: var(--color-primary);
  transform: translateY(-1px);
}
.boost-level:disabled {
  cursor: not-allowed;
  opacity: 0.58;
  transform: none;
}
.boost-level.active.is-basic {
  border-color: var(--color-cta);
  background: var(--color-cta-light);
}
.boost-level.active.is-pro {
  border-color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}
.boost-level-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}
.boost-level-topline strong {
  font-size: var(--fs-md);
}
.boost-level-topline em {
  padding: 0.15rem 0.5rem;
  border-radius: var(--radius-full);
  color: var(--color-cta);
  background: var(--color-cta-light);
  font-size: 0.68rem;
  font-style: normal;
  font-weight: 800;
}
.boost-level.is-pro .boost-level-topline em {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.14);
}
.boost-level-price {
  color: var(--color-text-primary);
  font-size: var(--fs-xl);
  font-weight: 900;
}
.boost-level-duration {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.boost-level ul {
  display: grid;
  gap: 0.3rem;
  margin-top: var(--space-xs);
  list-style: none;
}
.boost-level li {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.boost-level li :deep(.maskan-icon) {
  flex: 0 0 auto;
  color: var(--color-success);
}

.boost-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-sm);
}
.boost-option {
  display: grid;
  gap: 2px;
  padding: var(--space-sm) var(--space-md);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  background: var(--color-bg);
  text-align: center;
  cursor: pointer;
}
.boost-option:hover {
  background: var(--color-surface-hover);
}
.boost-option.active {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: rgba(92, 133, 197, 0.12);
}
.boost-option span {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.boost-option.active span {
  color: inherit;
}

.boost-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  background: var(--color-surface-hover);
}
.boost-total > span {
  display: grid;
}
.boost-total small {
  color: var(--color-text-tertiary);
}
.boost-total > strong {
  color: var(--color-cta);
  font-size: var(--fs-lg);
  white-space: nowrap;
}

.boost-separate-hint {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  margin: 0 0 var(--space-md);
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  background: var(--color-bg);
  font-size: var(--fs-xs);
}

.status-message {
  margin: var(--space-sm) 0;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
}
.status-message.error {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.12);
}

[data-theme='dark'] .boost-card {
  border-color: var(--color-border);
}
[data-theme='dark'] .boost-level.active.is-pro {
  background: rgba(245, 158, 11, 0.09);
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .boost-overlay {
    align-items: flex-end;
    padding: 0;
  }
  .boost-card {
    max-height: 94vh;
    padding: var(--space-lg) var(--space-md);
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }
  .boost-icon {
    width: 52px;
    height: 52px;
  }
  .boost-levels {
    grid-template-columns: 1fr;
  }
  .boost-options {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .boost-option {
    padding-inline: var(--space-xs);
  }
  .boost-total {
    align-items: flex-start;
  }
}

@media (max-width: 380px) {
  .boost-options {
    grid-template-columns: 1fr;
  }
}
</style>
