<template>
  <article class="unit-card" :class="{ managed: unit.managed }">
    <header class="unit-header">
      <div>
        <h3>{{ unitName }}</h3>
        <span>{{ $t('owner.property_detail.floor') }} {{ unit.floor }}</span>
      </div>
      <span class="unit-status" :class="`is-${unit.status}`">{{
        $t(`owner.property_detail.status_${unit.status}`)
      }}</span>
    </header>

    <div class="unit-specs">
      <span>🛏 {{ unit.bedrooms }} {{ $t('owner.property_detail.bedrooms') }}</span>
      <span>🚿 {{ unit.bathrooms }} {{ $t('owner.property_detail.bathrooms') }}</span>
      <span>📐 {{ unit.area }} {{ $t('property.area_unit') }}</span>
    </div>

    <div v-if="unit.managed" class="managed-plan-badge">
      <MaskanIcon name="check" size="18px" />
      <span>{{ $t('owner.property_detail.included_in_plan') }}</span>
    </div>

    <div v-else class="unit-plan-lock">
      <MaskanIcon name="shield" size="28px" />
      <div>
        <strong>{{ $t('owner.property_detail.not_included_title') }}</strong>
        <p>{{ $t('owner.property_detail.not_included_desc') }}</p>
        <NuxtLink :to="localePath('/owner/subscription')" class="view-plan-link">
          {{ $t('owner.property_detail.view_plan') }}
          <span aria-hidden="true">{{ locale === 'ar' ? '←' : '→' }}</span>
        </NuxtLink>
      </div>
    </div>

    <template v-if="unit.managed">
      <div class="basic-management">
        <h4>{{ $t('owner.property_detail.basic_information') }}</h4>
        <template v-if="unit.management?.tenant">
          <div class="tenant-row">
            <div class="tenant-avatar">
              <img v-if="unit.management.tenant.avatar" :src="unit.management.tenant.avatar" alt="" />
              <span v-else>{{ unit.management.tenant.name?.[0] || 'م' }}</span>
            </div>
            <div class="tenant-identity">
              <strong>{{ unit.management.tenant.name }}</strong>
              <small>{{ $t('owner.property_detail.current_tenant') }}</small>
            </div>
          </div>
          <div class="tenant-contacts">
            <a :href="`tel:${unit.management.tenant.phone}`">
              <span>{{ $t('auth.phone') }}</span>
              <strong dir="ltr">{{ unit.management.tenant.phone }}</strong>
            </a>
            <a v-if="unit.management.tenant.email" :href="`mailto:${unit.management.tenant.email}`">
              <span>{{ $t('auth.email') }}</span>
              <strong dir="ltr">{{ unit.management.tenant.email }}</strong>
            </a>
            <div v-else>
              <span>{{ $t('auth.email') }}</span>
              <strong>{{ $t('owner.property_detail.not_provided') }}</strong>
            </div>
          </div>
          <dl class="basic-grid">
            <div>
              <dt>{{ $t('owner.property_detail.rental_period') }}</dt>
              <dd>{{ formatDate(unit.management.startDate) }} — {{ formatDate(unit.management.endDate) }}</dd>
            </div>
            <div>
              <dt>{{ $t('owner.property_detail.rent_amount') }}</dt>
              <dd>{{ formatPrice(Number(unit.management.rentAmount || 0)) }}</dd>
            </div>
            <div>
              <dt>{{ $t('booking.rental_type') }}</dt>
              <dd>{{ labelOrDash('booking.rental_', unit.management.rentalType) }}</dd>
            </div>
            <div>
              <dt>{{ $t('billing.status') }}</dt>
              <dd>{{ labelOrDash('booking.status_', unit.management.bookingStatus) }}</dd>
            </div>
          </dl>
        </template>
        <div v-else class="no-tenant">
          <MaskanIcon name="home" size="24px" /> {{ $t('owner.property_detail.no_tenant') }}
        </div>
      </div>

      <template v-if="advancedAccess">
        <div class="advanced-management">
          <div class="advanced-stat">
            <span>{{ $t('owner.property_detail.unit_total_revenue') }}</span>
            <strong>{{ formatPrice(Number(unit.advanced?.totalRevenue || 0)) }}</strong>
          </div>
        </div>
        <div class="complaints-panel">
          <h4>{{ $t('owner.property_detail.complaints') }}</h4>
          <p>{{ $t('owner.property_detail.no_complaints') }}</p>
        </div>
      </template>

      <template v-else>
        <LockedFeature
          :message="$t('owner.property_detail.revenue_locked_short')"
          :link-label="$t('owner.property_detail.subscribe_to_unlock')"
        >
          <div class="blurred-preview advanced-preview">
            <span>{{ $t('owner.property_detail.unit_total_revenue') }}</span>
            <strong>{{ formatPrice(640) }}</strong>
          </div>
        </LockedFeature>
        <LockedFeature
          :message="$t('owner.property_detail.complaints_locked_short')"
          :link-label="$t('owner.property_detail.subscribe_to_unlock')"
        >
          <div class="blurred-preview complaint-preview">
            <div>
              <strong>{{ $t('owner.property_detail.complaints') }}</strong
              ><span>2</span>
            </div>
            <p>
              {{ $t('owner.property_detail.complaint_maintenance') }} —
              {{ $t('owner.property_detail.complaint_status_open') }}
            </p>
          </div>
        </LockedFeature>
      </template>
    </template>
  </article>
</template>

<script setup lang="ts">
const props = defineProps<{
  unit: any
  advancedAccess: boolean
}>()

const localePath = useLocalePath()
const { t, locale } = useI18n()
const { formatPrice } = useUtils()

const unitName = computed(() =>
  props.unit.unitNumber
    ? t('owner.property_detail.unit_name', { number: props.unit.unitNumber })
    : t('owner.property_detail.unit_without_number'),
)

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(locale.value === 'ar' ? 'ar-JO' : 'en-GB')
}

function labelOrDash(prefix: string, value?: string | null) {
  return value ? t(`${prefix}${value}`) : '—'
}
</script>

<style scoped>
.unit-card {
  min-width: 0;
  overflow: hidden;
  padding: var(--space-lg);
  border: 1px solid var(--color-border-light);
  border-top: 4px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
.unit-card.managed {
  border-top-color: var(--color-cta);
}
.unit-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}
.unit-header h3 {
  font-size: var(--fs-lg);
}
.unit-header div > span {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.unit-status {
  padding: 0.2rem 0.65rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.unit-status.is-available {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.12);
}
.unit-status.is-occupied {
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.12);
}
.unit-specs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border-light);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.managed-plan-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  margin: var(--space-md) 0;
  padding: 0.65rem;
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: var(--radius-md);
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.08);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.unit-plan-lock {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  margin-top: var(--space-md);
  padding: var(--space-md);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: var(--radius-md);
  color: var(--color-warning);
  background: rgba(245, 158, 11, 0.07);
}
.unit-plan-lock > div {
  min-width: 0;
  display: grid;
  gap: 4px;
}
.unit-plan-lock strong {
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
}
.unit-plan-lock p {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.65;
}
.view-plan-link {
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  color: var(--color-cta);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.view-plan-link:hover {
  color: var(--color-cta-hover);
}
.basic-management,
.advanced-management {
  padding: var(--space-md);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
.basic-management h4,
.complaints-panel h4 {
  margin-bottom: var(--space-sm);
  font-size: var(--fs-sm);
}
.tenant-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}
.tenant-identity {
  display: grid;
}
.tenant-identity small {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.tenant-avatar {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 50%;
  color: #fff;
  background: var(--color-primary);
  font-weight: 800;
}
.tenant-avatar img {
  width: 100%;
  height: 100%;
  border-radius: inherit;
  object-fit: cover;
}
.tenant-contacts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}
.tenant-contacts > * {
  min-width: 0;
  display: grid;
  gap: 2px;
  padding: var(--space-sm);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}
.tenant-contacts span {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.tenant-contacts strong {
  overflow-wrap: anywhere;
  color: var(--color-text-primary);
  font-size: var(--fs-xs);
}
.tenant-contacts a:hover {
  border-color: var(--color-cta);
}
.basic-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
}
.basic-grid > div {
  min-width: 0;
}
.basic-grid dt {
  color: var(--color-text-tertiary);
  font-size: var(--fs-xs);
}
.basic-grid dd {
  overflow-wrap: anywhere;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
}
.no-tenant {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  color: var(--color-text-secondary);
  text-align: center;
}
.advanced-management {
  display: grid;
  gap: var(--space-sm);
  margin-top: var(--space-md);
}
.advanced-stat {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}
.advanced-stat span,
.complaints-panel p {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.advanced-stat strong {
  color: var(--color-cta);
}
.complaints-panel {
  margin-top: var(--space-md);
  padding: var(--space-md);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  background: var(--color-bg);
}
/* Doubled class keeps these overrides above LockedFeature's :slotted(.blurred-preview) base. */
.blurred-preview.advanced-preview {
  font-size: var(--fs-sm);
}
.blurred-preview.complaint-preview {
  min-height: 132px;
  display: grid;
  align-content: center;
  gap: var(--space-sm);
  font-size: var(--fs-sm);
}
.complaint-preview div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.complaint-preview p {
  color: var(--color-text-secondary);
}

@media (max-width: 620px) {
  .basic-grid {
    grid-template-columns: 1fr;
  }
  .tenant-contacts {
    grid-template-columns: 1fr;
  }
  .unit-card {
    padding: var(--space-md);
  }
}
</style>
