<template>
  <div class="subscription-page">
    <div class="container">
      <header class="page-head">
        <p class="owner-kicker">{{ $t('subscription.kicker') }}</p>
        <h1>{{ $t('subscription.title') }}</h1>
        <p class="page-subtitle">{{ $t('subscription.subtitle') }}</p>
      </header>

      <section v-if="!isLoading" class="usage-card">
        <div class="usage-icon"><MaskanIcon name="settings" size="28px" /></div>
        <div>
          <strong>{{ $t('subscription.managed_units_usage') }}</strong>
          <p v-if="management.managedUnitsLimit === -1">
            {{ $t('subscription.usage_unlimited', { count: management.managedUnitsCount }) }}
          </p>
          <p v-else>
            {{
              $t('subscription.usage_n_of_limit', {
                count: management.managedUnitsCount,
                limit: management.managedUnitsLimit,
              })
            }}
          </p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" @click="selectorOpen = true">
          {{ $t('subscription.choose_managed_units') }}
        </button>
      </section>

      <div v-if="isLoading" class="empty-state">
        <p>{{ $t('common.loading') }}</p>
      </div>

      <div v-else class="tiers-grid">
        <article
          v-for="tier in tiers"
          :key="tier.code"
          class="tier-card"
          :class="{ active: tier.code === currentTier }"
        >
          <span v-if="tier.code === currentTier" class="tier-badge">
            {{ $t('subscription.current') }}
          </span>
          <h2>{{ tierName(tier) }}</h2>
          <p class="tier-desc">{{ tierDescription(tier) }}</p>

          <p class="tier-price">
            <strong>{{ formatPrice(tier.monthlyPriceJod) }}</strong>
            <span>/{{ $t('subscription.per_month') }}</span>
          </p>

          <ul class="tier-features">
            <li>
              <MaskanIcon name="check" size="18px" />
              {{ $t('subscription.base_plan_includes', { n: tier.managedUnitsLimit }) }}
            </li>
            <li v-if="tier.monthlyListingLimit">
              <MaskanIcon name="check" size="18px" />
              {{
                tier.monthlyListingLimit === -1
                  ? $t('subscription.monthly_listings_unlimited')
                  : $t('subscription.monthly_listings', { n: tier.monthlyListingLimit })
              }}
            </li>
            <li v-for="feature in tier.features" :key="feature">
              <MaskanIcon name="check" size="18px" />
              {{ $t(`subscription.feat_${feature}`) }}
            </li>
          </ul>

          <div v-if="tier.maxExtraUnits > 0" class="extra-unit-box">
            <div class="extra-unit-head">
              <div>
                <strong>{{ $t('subscription.extra_units') }}</strong>
                <span>{{ $t('subscription.extra_unit_price', { price: formatPrice(tier.extraUnitPriceJod) }) }}</span>
              </div>
              <div class="quantity-control">
                <button
                  type="button"
                  :aria-label="$t('subscription.decrease_extra')"
                  :disabled="extraUnitsFor(tier) <= minExtraUnitsFor(tier) || !tierCanCoverUsage(tier)"
                  @click="changeExtraUnits(tier, -1)"
                >
                  −
                </button>
                <input
                  inputmode="numeric"
                  type="number"
                  :min="minExtraUnitsFor(tier)"
                  :max="tier.maxExtraUnits"
                  :value="extraUnitsFor(tier)"
                  :aria-label="$t('subscription.extra_units')"
                  :disabled="!tierCanCoverUsage(tier)"
                  @input="setExtraUnitsFromInput(tier, $event)"
                />
                <button
                  type="button"
                  :aria-label="$t('subscription.increase_extra')"
                  :disabled="extraUnitsFor(tier) >= tier.maxExtraUnits || !tierCanCoverUsage(tier)"
                  @click="changeExtraUnits(tier, 1)"
                >
                  +
                </button>
              </div>
            </div>

            <dl class="plan-total">
              <div>
                <dt>{{ $t('subscription.total_capacity') }}</dt>
                <dd>{{ $t('subscription.units_count', { count: totalUnitsFor(tier) }) }}</dd>
              </div>
              <div>
                <dt>{{ $t('subscription.total_monthly') }}</dt>
                <dd>{{ formatPrice(totalPriceFor(tier)) }}</dd>
              </div>
            </dl>
          </div>

          <p v-if="recommendationFor(tier)" class="economy-note">
            <MaskanIcon name="stats" size="18px" />
            <span>{{ $t('subscription.economy_hint', recommendationFor(tier) || {}) }}</span>
          </p>
          <p v-else-if="tier.code === 'elite'" class="economy-note">
            <MaskanIcon name="stats" size="18px" />
            <span>{{ $t('subscription.custom_plan_hint', { units: totalMaximumUnits(tier) }) }}</span>
          </p>

          <p v-if="!tierCanCoverUsage(tier)" class="capacity-warning">
            {{ $t('subscription.capacity_too_low', { count: management.managedUnitsCount }) }}
          </p>

          <button
            class="btn btn-block"
            :class="canSubmitTier(tier) ? 'btn-primary' : 'btn-ghost'"
            :disabled="!canSubmitTier(tier)"
            @click="upgrade(tier)"
          >
            {{ buttonLabel(tier) }}
          </button>
        </article>
      </div>

      <aside class="boost-separate-note">
        <MaskanIcon name="stats" size="28px" />
        <div>
          <strong>{{ $t('subscription.boost_not_included_title') }}</strong>
          <p>{{ $t('subscription.boost_not_included_desc') }}</p>
        </div>
      </aside>

      <p v-if="errorMessage" class="status-message error">{{ errorMessage }}</p>
    </div>
    <ManagedUnitsModal v-model="selectorOpen" @saved="load" />
    <CliqPaymentDialog :request="cliqRequest" @close="cliqRequest = null" />
  </div>
</template>

<script setup lang="ts">
import type { CliqPaymentRequest } from '~/components/owner/CliqPaymentDialog.vue'

definePageMeta({ layout: 'owner', middleware: 'owner' })

interface SubscriptionTier {
  code: string
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  monthlyPriceJod: number
  managedUnitsLimit: number
  extraUnitPriceJod: number
  maxExtraUnits: number
  monthlyListingLimit: number
  features: string[]
}

const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('subscription.title')} — ${t('app.name')}` })

const tiers = ref<SubscriptionTier[]>([])
const currentTier = ref('free')
const currentExtraUnits = ref(0)
const selectedExtraUnits = ref<Record<string, number>>({})
const isLoading = ref(false)
const busyTier = ref('')
const errorMessage = ref('')
const selectorOpen = ref(false)
const cliqRequest = ref<CliqPaymentRequest | null>(null)
const management = reactive({ managedUnitsCount: 0, managedUnitsLimit: 3, extraUnits: 0 })

function numericValue(value: unknown, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeTier(raw: any): SubscriptionTier {
  return {
    code: String(raw.code || ''),
    nameAr: String(raw.name_ar ?? raw.nameAr ?? raw.code ?? ''),
    nameEn: String(raw.name_en ?? raw.nameEn ?? raw.code ?? ''),
    descriptionAr: String(raw.description_ar ?? raw.descriptionAr ?? ''),
    descriptionEn: String(raw.description_en ?? raw.descriptionEn ?? ''),
    monthlyPriceJod: numericValue(raw.monthly_price_jod ?? raw.monthlyPriceJod),
    managedUnitsLimit: numericValue(raw.managed_units_limit ?? raw.managedUnitsLimit),
    extraUnitPriceJod: numericValue(raw.extra_unit_price_jod ?? raw.extraUnitPriceJod),
    maxExtraUnits: Math.max(0, Math.trunc(numericValue(raw.max_extra_units ?? raw.maxExtraUnits))),
    monthlyListingLimit: numericValue(raw.monthly_listing_limit ?? raw.monthlyListingLimit),
    features: Array.isArray(raw.features) ? raw.features : [],
  }
}

function clampExtraUnits(tier: SubscriptionTier, value: number) {
  const minimum = minExtraUnitsFor(tier)
  return Math.min(tier.maxExtraUnits, Math.max(minimum, Math.trunc(value || 0)))
}

function tierName(tier: SubscriptionTier) {
  return locale.value === 'ar' ? tier.nameAr : tier.nameEn
}

function tierDescription(tier: SubscriptionTier) {
  return locale.value === 'ar' ? tier.descriptionAr : tier.descriptionEn
}

function extraUnitsFor(tier: SubscriptionTier) {
  return selectedExtraUnits.value[tier.code] ?? minExtraUnitsFor(tier)
}

function totalMaximumUnits(tier: SubscriptionTier) {
  return tier.managedUnitsLimit + tier.maxExtraUnits
}

function tierCanCoverUsage(tier: SubscriptionTier) {
  return totalMaximumUnits(tier) >= management.managedUnitsCount
}

function minExtraUnitsFor(tier: SubscriptionTier) {
  const requiredForUsage = Math.max(0, management.managedUnitsCount - tier.managedUnitsLimit)
  const paidFreeMinimum = tier.code === currentTier.value && tier.code === 'free' && currentExtraUnits.value > 0 ? 1 : 0
  return Math.min(tier.maxExtraUnits, Math.max(requiredForUsage, paidFreeMinimum))
}

function totalUnitsFor(tier: SubscriptionTier) {
  return tier.managedUnitsLimit + extraUnitsFor(tier)
}

function totalPriceFor(tier: SubscriptionTier) {
  return Number((tier.monthlyPriceJod + extraUnitsFor(tier) * tier.extraUnitPriceJod).toFixed(2))
}

function setExtraUnits(tier: SubscriptionTier, value: number) {
  selectedExtraUnits.value = {
    ...selectedExtraUnits.value,
    [tier.code]: clampExtraUnits(tier, value),
  }
}

function changeExtraUnits(tier: SubscriptionTier, amount: number) {
  setExtraUnits(tier, extraUnitsFor(tier) + amount)
}

function setExtraUnitsFromInput(tier: SubscriptionTier, event: Event) {
  setExtraUnits(tier, Number((event.target as HTMLInputElement).value))
}

function recommendationFor(tier: SubscriptionTier) {
  const index = tiers.value.findIndex((item) => item.code === tier.code)
  const nextTier = tiers.value[index + 1]
  if (!nextTier || tier.extraUnitPriceJod <= 0) return null

  const priceDifference = nextTier.monthlyPriceJod - tier.monthlyPriceJod
  const thresholdExtras = Math.max(1, Math.ceil(priceDifference / tier.extraUnitPriceJod - Number.EPSILON))

  return {
    units: tier.managedUnitsLimit + thresholdExtras,
    plan: tierName(nextTier),
    nextUnits: nextTier.managedUnitsLimit,
    price: formatPrice(nextTier.monthlyPriceJod),
  }
}

function isCurrentSelection(tier: SubscriptionTier) {
  return tier.code === currentTier.value && extraUnitsFor(tier) === currentExtraUnits.value
}

function canSubmitTier(tier: SubscriptionTier) {
  if (busyTier.value || !tierCanCoverUsage(tier) || isCurrentSelection(tier)) return false
  return totalPriceFor(tier) > 0
}

function buttonLabel(tier: SubscriptionTier) {
  if (busyTier.value === tier.code) return t('common.loading')
  if (isCurrentSelection(tier)) return t('subscription.current')
  if (tier.code === 'free' && totalPriceFor(tier) === 0) return t('subscription.free_plan_available')
  if (tier.code === currentTier.value) return t('subscription.update_plan')
  if (tier.code === 'free') return t('subscription.purchase_extra_units')
  return t('subscription.choose_plan')
}

async function load() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/subscriptions', {
      headers: await getAuthHeaders(),
    })
    if (!response.success) return

    const responseTiers: SubscriptionTier[] = (response.data?.tiers || []).map(normalizeTier)
    tiers.value = responseTiers
    currentTier.value = response.data?.management?.tierCode || response.data?.currentSubscription?.tier_code || 'free'
    Object.assign(management, response.data?.management || {})
    currentExtraUnits.value = Math.max(
      0,
      Math.trunc(
        numericValue(
          response.data?.management?.extraUnits ??
            response.data?.currentSubscription?.extra_units ??
            response.data?.currentSubscription?.extraUnits,
        ),
      ),
    )

    selectedExtraUnits.value = Object.fromEntries(
      responseTiers.map((tier) => {
        const initialValue =
          tier.code === currentTier.value
            ? currentExtraUnits.value
            : Math.max(0, management.managedUnitsCount - tier.managedUnitsLimit)
        return [tier.code, clampExtraUnits(tier, initialValue)]
      }),
    )
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('subscription.load_failed')
  } finally {
    isLoading.value = false
  }
}

async function upgrade(tier: SubscriptionTier) {
  if (!canSubmitTier(tier)) return

  busyTier.value = tier.code
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/payments/initiate', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        purpose: 'subscription',
        tierCode: tier.code,
        extraUnits: extraUnitsFor(tier),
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
    errorMessage.value = response.error?.message || t('subscription.upgrade_failed')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('subscription.upgrade_failed')
  } finally {
    busyTier.value = ''
  }
}

onMounted(load)
</script>

<style scoped>
.subscription-page {
  min-height: 100vh;
  background: var(--color-bg);
  padding: var(--space-xl) 0;
}
.page-head {
  margin-bottom: var(--space-xl);
  text-align: center;
}
.page-head h1 {
  font-size: var(--fs-2xl);
  margin-bottom: var(--space-xs);
  color: var(--color-text-primary);
}
.page-subtitle {
  color: var(--color-text-secondary);
}
.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.usage-card,
.boost-separate-note {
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
.usage-icon {
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.usage-card strong,
.boost-separate-note strong {
  color: var(--color-text-primary);
}
.usage-card p,
.boost-separate-note p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.boost-separate-note {
  grid-template-columns: auto 1fr;
  margin-top: var(--space-xl);
  border-color: rgba(255, 107, 53, 0.28);
  background: var(--color-cta-light);
}

.tiers-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-md);
  align-items: stretch;
}

.tier-card {
  background: var(--color-surface);
  border: 1.5px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  padding: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  position: relative;
  min-width: 0;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base),
    transform var(--transition-base);
}

.tier-card.active {
  border-color: var(--color-cta);
  box-shadow: 0 0 0 4px rgba(255, 107, 53, 0.12);
  transform: translateY(-4px);
}

.tier-badge {
  position: absolute;
  top: -12px;
  inset-inline-start: 50%;
  transform: translateX(-50%);
  background: var(--color-cta);
  color: #fff;
  font-size: var(--fs-xs);
  font-weight: 800;
  padding: 0.25rem 0.75rem;
  border-radius: var(--radius-full);
  white-space: nowrap;
}

.tier-card h2 {
  color: var(--color-text-primary);
  margin: 0;
  font-size: var(--fs-xl);
}
.tier-desc {
  color: var(--color-text-secondary);
  margin: 0;
  font-size: var(--fs-sm);
  min-height: 2.8em;
}
.tier-price {
  font-size: var(--fs-2xl);
  margin: var(--space-sm) 0;
  color: var(--color-text-primary);
}
.tier-price span {
  color: var(--color-text-tertiary);
  font-size: var(--fs-sm);
  font-weight: 500;
}

.tier-features {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  flex: 1;
}
.tier-features li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
}
.tier-features li svg,
.tier-features li img {
  color: var(--color-success);
  flex: 0 0 auto;
  margin-top: 0.1rem;
}

.extra-unit-box {
  padding: var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.extra-unit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}
.extra-unit-head > div:first-child {
  display: grid;
  gap: 0.15rem;
}
.extra-unit-head strong {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
}
.extra-unit-head span {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.quantity-control {
  display: inline-grid;
  grid-template-columns: 2rem 2.4rem 2rem;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-surface);
  flex: 0 0 auto;
}
.quantity-control button,
.quantity-control input {
  height: 2rem;
  border: 0;
  background: transparent;
  color: var(--color-text-primary);
  text-align: center;
  font: inherit;
}
.quantity-control button {
  cursor: pointer;
  font-size: 1.15rem;
}
.quantity-control button:hover:not(:disabled) {
  background: var(--color-cta-light);
  color: var(--color-cta);
}
.quantity-control button:disabled,
.quantity-control input:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.quantity-control input {
  width: 100%;
  border-inline: 1px solid var(--color-border);
  appearance: textfield;
  font-size: var(--fs-sm);
  font-weight: 800;
}
.quantity-control input::-webkit-outer-spin-button,
.quantity-control input::-webkit-inner-spin-button {
  appearance: none;
  margin: 0;
}

.plan-total {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-xs);
  margin: var(--space-sm) 0 0;
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border-light);
}
.plan-total div {
  display: grid;
  gap: 0.15rem;
}
.plan-total dt {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.plan-total dd {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
}

.economy-note,
.capacity-warning {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  margin: 0;
  padding: var(--space-sm);
  border-radius: var(--radius-md);
  font-size: var(--fs-xs);
  line-height: 1.55;
}
.economy-note {
  color: var(--color-text-secondary);
  background: var(--color-cta-light);
}
.economy-note svg,
.economy-note img {
  color: var(--color-cta);
  flex: 0 0 auto;
  margin-top: 0.1rem;
}
.capacity-warning {
  color: var(--color-error);
  background: rgba(239, 68, 68, 0.1);
}
.tier-card .btn {
  margin-top: var(--space-sm);
}

.status-message {
  margin-top: var(--space-md);
  padding: var(--space-md);
  border-radius: var(--radius-md);
  text-align: center;
}
.status-message.error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

@media (max-width: 1180px) {
  .tiers-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-lg);
  }
}

@media (max-width: 620px) {
  .usage-card {
    grid-template-columns: auto 1fr;
  }
  .usage-card .btn {
    grid-column: 1 / -1;
    width: 100%;
  }
  .tiers-grid {
    grid-template-columns: 1fr;
    gap: var(--space-xl);
  }
  .tier-card.active {
    transform: none;
  }
}
</style>
