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
          <p v-if="management.managedUnitsLimit === -1">{{ $t('subscription.usage_unlimited', { count: management.managedUnitsCount }) }}</p>
          <p v-else>{{ $t('subscription.usage_n_of_limit', { count: management.managedUnitsCount, limit: management.managedUnitsLimit }) }}</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" @click="selectorOpen = true">{{ $t('subscription.choose_managed_units') }}</button>
      </section>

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
              {{ tier.managed_units_limit === -1
                ? $t('subscription.unlimited_managed_units')
                : $t('subscription.up_to_n_managed_units', { n: tier.managed_units_limit })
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
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const { locale, t } = useI18n()
const { formatPrice } = useUtils()
const { getAuthHeaders } = useAuth()
const localePath = useLocalePath()

useHead({ title: () => `${t('subscription.title')} — ${t('app.name')}` })

const tiers = ref<any[]>([])
const currentTier = ref<string>('free')
const isLoading = ref(false)
const busy = ref(false)
const errorMessage = ref('')
const selectorOpen = ref(false)
const management = reactive({ managedUnitsCount: 0, managedUnitsLimit: 3 })

async function load() {
  isLoading.value = true
  try {
    const response = await $fetch<any>('/api/subscriptions', {
      headers: await getAuthHeaders(),
    })
    if (response.success) {
      tiers.value = response.data?.tiers || []
      currentTier.value = response.data?.management?.tierCode || 'free'
      Object.assign(management, response.data?.management || {})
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

.usage-card, .boost-separate-note { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: var(--space-md); margin-bottom: var(--space-xl); padding: var(--space-md); border: 1px solid var(--color-border); border-radius: var(--radius-lg); background: var(--color-surface); }
.usage-icon { width: 52px; height: 52px; display: grid; place-items: center; border-radius: var(--radius-md); background: var(--color-bg); }
.usage-card strong, .boost-separate-note strong { color: var(--color-text-primary); }
.usage-card p, .boost-separate-note p { color: var(--color-text-secondary); font-size: var(--fs-sm); }
.boost-separate-note { grid-template-columns: auto 1fr; margin-top: var(--space-xl); border-color: rgba(255,107,53,0.28); background: var(--color-cta-light); }

.tiers-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-lg);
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
  transition: border-color var(--transition-base), box-shadow var(--transition-base), transform var(--transition-base);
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

.tier-card .btn {
  margin-top: var(--space-md);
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

@media (max-width: 900px) {
  .tiers-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .usage-card { grid-template-columns: auto 1fr; }
  .usage-card .btn { grid-column: 1 / -1; width: 100%; }
  .tiers-grid {
    grid-template-columns: 1fr;
    gap: var(--space-xl);
  }

  .tier-card.active {
    transform: none;
  }
}
</style>
