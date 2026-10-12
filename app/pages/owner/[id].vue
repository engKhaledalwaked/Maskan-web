<template>
  <div class="owner-page">
    <div class="container">
      <div class="page-actions">
        <NuxtLink :to="localePath('/owner/manage')" class="back-btn">
          <span>{{ locale === 'ar' ? '→' : '←' }}</span>
          {{ $t('owner.property_detail.back') }}
        </NuxtLink>
        <button type="button" class="delete-property-btn" :disabled="isDeleting" @click="showDeleteConfirmation = true">
          {{ $t('owner.property_detail.delete') }}
        </button>
      </div>

      <div v-if="isLoading" class="detail-loading">
        <div class="skeleton-block hero-skeleton"></div>
        <div class="skeleton-block units-skeleton"></div>
      </div>

      <div v-else-if="loadError" class="load-error" role="alert">
        <MaskanIcon name="building" size="48px" />
        <p>{{ loadError }}</p>
        <button type="button" class="btn btn-secondary" @click="loadProperty">{{ $t('common.retry') }}</button>
      </div>

      <template v-else-if="property">
        <section class="property-hero">
          <img :src="property.image" :alt="property.name" class="hero-img" />
          <div class="hero-info">
            <div class="hero-topline">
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
              <span class="managed-badge">
                {{ $t('owner.property_detail.managed_count_short', { count: managedInProperty }) }}
              </span>
            </div>
            <h1>{{ property.name }}</h1>
            <p class="hero-address">
              <MaskanIcon name="location" size="18px" /> {{ property.city }} — {{ property.address }}
            </p>
            <div class="hero-stats">
              <div>
                <strong>{{ property.unitsCount }}</strong
                ><span>{{ $t('owner.manage.unit') }}</span>
              </div>
              <div>
                <strong class="text-success">{{ property.availableUnits }}</strong
                ><span>{{ $t('owner.home.available_short') }}</span>
              </div>
              <div>
                <strong class="text-warning">{{ property.occupiedUnits }}</strong
                ><span>{{ $t('owner.home.occupied_short') }}</span>
              </div>
              <div>
                <strong class="text-cta">{{ Number(property.rating || 0).toFixed(1) }}</strong
                ><span>⭐ {{ $t('owner.manage.rating') }}</span>
              </div>
            </div>
          </div>
        </section>

        <section id="managed-units" class="management-summary" :class="{ 'is-free': subscription.tierCode === 'free' }">
          <div class="summary-icon"><MaskanIcon name="settings" size="28px" /></div>
          <div>
            <p class="owner-kicker">{{ $t('owner.property_detail.management_kicker') }}</p>
            <h2>{{ $t('owner.property_detail.management_title') }}</h2>
            <p v-if="subscription.managedUnitsLimit === -1">
              {{ $t('owner.property_detail.management_unlimited', { count: subscription.managedUnitsCount }) }}
            </p>
            <p v-else>
              {{
                $t('owner.property_detail.management_usage', {
                  count: subscription.managedUnitsCount,
                  limit: subscription.managedUnitsLimit,
                })
              }}
            </p>
            <small>{{ $t('owner.property_detail.boost_separate_note') }}</small>
          </div>
          <NuxtLink :to="localePath('/owner/subscription')" class="btn btn-secondary btn-sm">
            {{
              subscription.advancedAccess
                ? $t('owner.property_detail.manage_subscription')
                : $t('owner.property_detail.unlock_advanced')
            }}
          </NuxtLink>
        </section>

        <section class="portfolio-revenue">
          <div class="section-heading">
            <div>
              <p class="owner-kicker">{{ $t('owner.property_detail.advanced_kicker') }}</p>
              <h2>{{ $t('owner.property_detail.property_monthly_revenue') }}</h2>
            </div>
            <strong v-if="subscription.advancedAccess">{{
              formatPrice(Number(property.currentMonthRevenue || 0))
            }}</strong>
          </div>
          <LockedFeature
            v-if="!subscription.advancedAccess"
            compact
            :message="$t('owner.property_detail.advanced_subscription_required')"
            :link-label="$t('owner.property_detail.view_subscriptions')"
          >
            <div class="blurred-preview">{{ formatPrice(1280) }}</div>
          </LockedFeature>
        </section>

        <section class="units-section">
          <div class="section-heading">
            <div>
              <p class="owner-kicker">{{ $t('owner.property_detail.units_kicker') }}</p>
              <h2>{{ $t('owner.property_detail.units_title') }}</h2>
            </div>
          </div>

          <div class="units-grid">
            <OwnerUnitCard
              v-for="unit in property.units"
              :key="unit.id"
              :unit="unit"
              :advanced-access="subscription.advancedAccess"
            />
          </div>
        </section>
      </template>
    </div>

    <Teleport to="body">
      <div v-if="showDeleteConfirmation" class="delete-modal-overlay" @click.self="showDeleteConfirmation = false">
        <section class="delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-property-title">
          <h2 id="delete-property-title">{{ $t('owner.property_detail.delete_confirm_title') }}</h2>
          <p>{{ $t('owner.property_detail.delete_confirm_description') }}</p>
          <p v-if="deleteError" class="delete-error" role="alert">{{ deleteError }}</p>
          <div class="delete-modal-actions">
            <button
              type="button"
              class="btn btn-secondary"
              :disabled="isDeleting"
              @click="showDeleteConfirmation = false"
            >
              {{ $t('common.cancel') }}
            </button>
            <button type="button" class="delete-confirm-btn" :disabled="isDeleting" @click="deleteProperty">
              {{
                isDeleting ? $t('owner.property_detail.deleting') : $t('owner.property_detail.delete_confirm_action')
              }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'owner', middleware: 'owner' })

const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const { t, locale } = useI18n()
const { getAuthHeaders } = useAuth()
const { formatPrice } = useUtils()

const property = ref<any>(null)
const subscription = reactive({ tierCode: 'free', managedUnitsLimit: 3, managedUnitsCount: 0, advancedAccess: false })
const isLoading = ref(true)
const loadError = ref('')
const showDeleteConfirmation = ref(false)
const isDeleting = ref(false)
const deleteError = ref('')

useHead({
  title: () => (property.value ? `${property.value.name} — ${t('app.name')}` : t('owner.property_detail.page_title')),
})

const managedInProperty = computed(() => property.value?.units?.filter((unit: any) => unit.managed).length || 0)

onMounted(loadProperty)
watch(() => route.params.id, loadProperty)

async function loadProperty() {
  isLoading.value = true
  loadError.value = ''
  try {
    const response = await $fetch<any>(`/api/owner/properties/${route.params.id}`, { headers: await getAuthHeaders() })
    if (!response.success) {
      loadError.value = response.error?.message || t('owner.property_detail.load_failed')
      return
    }
    property.value = response.data.property
    Object.assign(subscription, response.data.subscription)
    await nextTick()
    if (route.hash === '#managed-units')
      document.getElementById('managed-units')?.scrollIntoView({ behavior: 'smooth' })
  } catch (error: any) {
    loadError.value = error?.data?.error?.message || t('owner.property_detail.load_failed')
  } finally {
    isLoading.value = false
  }
}

async function deleteProperty() {
  if (isDeleting.value) return
  isDeleting.value = true
  deleteError.value = ''
  try {
    const response = await $fetch<any>(`/api/owner/properties/${route.params.id}`, {
      method: 'DELETE',
      headers: await getAuthHeaders(),
    })
    if (!response.success) {
      deleteError.value =
        response.error?.code === 'PROPERTY_HAS_BOOKINGS'
          ? t('owner.property_detail.delete_has_bookings')
          : response.error?.message || t('owner.property_detail.delete_failed')
      return
    }
    await router.push(localePath('/owner/manage'))
  } catch (error: any) {
    deleteError.value =
      error?.data?.error?.code === 'PROPERTY_HAS_BOOKINGS'
        ? t('owner.property_detail.delete_has_bookings')
        : error?.data?.error?.message || t('owner.property_detail.delete_failed')
  } finally {
    isDeleting.value = false
  }
}
</script>

<style scoped>
.page-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-cta);
  font-weight: 800;
  font-size: var(--fs-sm);
}
.delete-property-btn,
.delete-confirm-btn {
  border: 1px solid var(--color-error);
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-error);
  padding: 0.55rem 0.9rem;
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 800;
}
.delete-confirm-btn {
  background: var(--color-error);
  color: #fff;
}
.detail-loading {
  display: grid;
  gap: var(--space-lg);
}
.hero-skeleton {
  min-height: 250px;
}
.units-skeleton {
  min-height: 420px;
}
.load-error {
  min-height: 340px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: var(--space-md);
  color: var(--color-text-secondary);
  text-align: center;
}

.property-hero {
  display: grid;
  grid-template-columns: minmax(260px, 360px) 1fr;
  overflow: hidden;
  margin-bottom: var(--space-xl);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
.hero-img {
  width: 100%;
  height: 100%;
  min-height: 250px;
  object-fit: cover;
  background: #eaf1fb;
}
.hero-info {
  padding: var(--space-xl);
}
.hero-topline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}
.hero-info h1 {
  margin: var(--space-sm) 0;
  font-size: var(--fs-2xl);
}
.hero-address {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
}
.status-pill,
.managed-badge {
  display: inline-flex;
  padding: 0.25rem 0.7rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.status-pill.boosted {
  color: var(--color-cta);
  background: var(--color-cta-light);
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
.managed-badge {
  color: var(--color-primary);
}
.hero-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-sm);
  margin-top: var(--space-xl);
}
.hero-stats > div {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
}
.hero-stats strong {
  font-size: var(--fs-xl);
  line-height: 1.2;
}
.hero-stats span {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
}
.text-success {
  color: var(--color-success);
}
.text-warning {
  color: var(--color-warning);
}
.text-cta {
  color: var(--color-cta);
}

.management-summary {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
  padding: var(--space-lg);
  scroll-margin-top: calc(var(--navbar-height) + var(--space-lg));
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}
.management-summary.is-free {
  border-color: rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.06);
}
.summary-icon {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.management-summary h2 {
  font-size: var(--fs-lg);
}
.management-summary p:not(.owner-kicker) {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.management-summary small {
  color: var(--color-warning);
  font-weight: 700;
}
.owner-kicker {
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.portfolio-revenue {
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  margin-bottom: var(--space-xl);
  padding: var(--space-lg);
}
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}
.section-heading h2 {
  font-size: var(--fs-xl);
}
.section-heading > strong {
  color: var(--color-cta);
  font-size: var(--fs-2xl);
}
.units-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
}
.delete-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: grid;
  place-items: center;
  padding: var(--space-md);
  background: rgba(15, 23, 42, 0.58);
}
.delete-modal {
  width: min(100%, 460px);
  padding: var(--space-xl);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-xl);
}
.delete-modal h2 {
  margin-bottom: var(--space-sm);
  font-size: var(--fs-xl);
}
.delete-modal > p {
  color: var(--color-text-secondary);
  line-height: 1.8;
}
.delete-error {
  margin-top: var(--space-md);
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  color: var(--color-error) !important;
  background: rgba(239, 68, 68, 0.1);
}
.delete-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-sm);
  margin-top: var(--space-xl);
}

@media (max-width: 900px) {
  .property-hero {
    grid-template-columns: 1fr;
  }
  .hero-img {
    height: 230px;
    min-height: 0;
  }
  .units-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .management-summary {
    grid-template-columns: auto 1fr;
    padding: var(--space-md);
  }
  .management-summary .btn {
    grid-column: 1 / -1;
    width: 100%;
  }
  .hero-info {
    padding: var(--space-lg);
  }
  .hero-stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .delete-modal-actions {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
