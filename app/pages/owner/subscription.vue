<template>
  <div class="subscription-page">
    <div class="container-md">
      <header class="page-head">
        <p class="owner-kicker">{{ $t('subscription.kicker') }}</p>
        <h1>{{ $t('subscription.title') }}</h1>
        <p class="page-subtitle">{{ $t('subscription.subtitle') }}</p>
      </header>

      <div v-if="isLoading" class="empty-state"><p>{{ $t('common.loading') }}</p></div>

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
          <h2>{{ locale === 'ar' ? tier.name_ar : tier.name_en }}</h2>
          <p class="tier-desc">{{ locale === 'ar' ? tier.description_ar : tier.description_en }}</p>

          <p class="tier-price">
            <strong>{{ formatPrice(tier.monthly_price_jod) }}</strong>
            <span v-if="tier.monthly_price_jod > 0">/{{ $t('subscription.per_month') }}</span>
          </p>

          <ul class="tier-features">
            <li>
              <MaskanIcon name="check" size="18px" />
              {{ tier.properties_limit === -1
                ? $t('subscription.unlimited_properties')
                : $t('subscription.up_to_n_properties', { n: tier.properties_limit })
              }}
            </li>
            <li v-for="feature in tier.features" :key="feature">
              <MaskanIcon name="check" size="18px" />
              {{ $t(`subscription.feat_${feature}`) }}
            </li>
          </ul>

          <button
            v-if="tier.code !== currentTier && tier.monthly_price_jod > 0"
            class="btn btn-primary btn-block"
            :disabled="busy"
            @click="upgrade(tier)"
          >
            {{ busy ? $t('common.loading') : $t('subscription.upgrade') }}
          </button>

          <button
            v-else-if="tier.code === currentTier"
            class="btn btn-ghost btn-block"
            disabled
          >
            {{ $t('subscription.current') }}
          </button>
        </article>
      </div>

      <p v-if="errorMessage" class="status-message error">{{ errorMessage }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()

useHead({ title: () => `${t('subscription.title')} — ${t('app.name')}` })

const tiers = ref<any[]>([])
const currentTier = ref<string>('free')
const isLoading = ref(false)
const busy = ref(false)
const errorMessage = ref('')

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/subscriptions', {
      headers: await getAuthHeaders(),
    })
    if (response.success) {
      tiers.value = response.data?.tiers || []
      currentTier.value = response.data?.subscription?.tier_code || 'free'
    }
  } finally {
    isLoading.value = false
  }
}

async function upgrade(tier: any) {
  busy.value = true
  errorMessage.value = ''
  try {
    const response = await $fetch<any>('/api/payments/initiate', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: { purpose: 'subscription', tierCode: tier.code },
    })
    if (response.success && response.data?.paymentUrl) {
      window.location.href = response.data.paymentUrl
      return
    }
    errorMessage.value = response.error?.message || t('subscription.upgrade_failed')
  } catch (err: any) {
    errorMessage.value = err?.data?.error?.message || t('subscription.upgrade_failed')
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.subscription-page { min-height: 100vh; background: var(--color-bg); padding: var(--space-xl) 0; }
.page-head { margin-bottom: var(--space-xl); text-align: center; }
.page-head h1 { font-size: var(--fs-2xl); margin-bottom: var(--space-xs); color: var(--color-text-primary); }
.page-subtitle { color: var(--color-text-secondary); }
.owner-kicker { color: var(--color-cta); font-size: var(--fs-sm); font-weight: 800; }

.tiers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--space-md);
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
}

.tier-card.active {
  border-color: var(--color-cta);
  box-shadow: 0 0 0 4px rgba(255, 107, 53, 0.12);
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
}

.tier-card h2 { color: var(--color-text-primary); margin: 0; font-size: var(--fs-xl); }
.tier-desc { color: var(--color-text-secondary); margin: 0; font-size: var(--fs-sm); }
.tier-price { font-size: var(--fs-2xl); margin: var(--space-sm) 0; color: var(--color-text-primary); }
.tier-price span { color: var(--color-text-tertiary); font-size: var(--fs-sm); font-weight: 500; }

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
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
}
.tier-features li svg,
.tier-features li img { color: var(--color-success); }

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
</style>
