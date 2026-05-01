<template>
  <div class="owner-page">
    <div class="container">

      <!-- Back Button & Header -->
      <div class="page-header">
        <NuxtLink :to="localePath('/owner/manage')" class="back-btn">
          <span class="back-arrow">{{ locale === 'ar' ? '→' : '←' }}</span>
          {{ $t('owner.property_detail.back') }}
        </NuxtLink>
        <div class="property-hero">
          <img :src="property.image" :alt="property.name" class="hero-img" />
          <div class="hero-info">
            <span class="status-pill" :class="{ boosted: property.featured }">
              {{ property.featured ? $t('owner.manage.boosted') : $t('owner.manage.normal') }}
            </span>
            <h1>{{ property.name }}</h1>
            <p class="hero-address">📍 {{ property.city }} — {{ property.address }}</p>
            <div class="hero-stats">
              <div class="hero-stat">
                <strong>{{ property.unitsCount }}</strong>
                <span>{{ $t('owner.manage.unit') }}</span>
              </div>
              <div class="hero-stat">
                <strong class="text-success">{{ property.availableUnits }}</strong>
                <span>{{ $t('owner.home.available_short') }}</span>
              </div>
              <div class="hero-stat">
                <strong class="text-warning">{{ property.occupiedUnits }}</strong>
                <span>{{ $t('owner.home.occupied_short') }}</span>
              </div>
              <div class="hero-stat">
                <strong class="text-cta">{{ property.rating.toFixed(1) }}</strong>
                <span>⭐ {{ $t('owner.manage.rating') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Units Section -->
      <section class="units-section">
        <h2 class="section-title">{{ $t('owner.property_detail.units_title') }}</h2>
        <div class="units-grid">
          <div
            v-for="unit in property.units"
            :key="unit.id"
            class="unit-card"
            :class="`status-${unit.status}`"
          >
            <!-- Unit Header -->
            <div class="unit-header">
              <div>
                <h3>{{ unit.name }}</h3>
                <span class="floor-badge">{{ $t('owner.property_detail.floor') }} {{ unit.floor }}</span>
              </div>
              <span class="unit-status-badge" :class="`badge-${unit.status}`">
                {{ $t(`owner.property_detail.status_${unit.status}`) }}
              </span>
            </div>

            <!-- Unit Meta -->
            <div class="unit-meta">
              <span>🛏 {{ unit.bedrooms }} {{ $t('owner.property_detail.bedrooms') }}</span>
              <span>🚿 {{ unit.bathrooms }} {{ $t('owner.property_detail.bathrooms') }}</span>
              <span>📐 {{ unit.area }} {{ $t('property.area_unit') }}</span>
            </div>

            <!-- Rent Info -->
            <div class="rent-info">
              <div class="rent-row">
                <span class="rent-label">{{ $t('owner.property_detail.rent_amount') }}</span>
                <strong class="rent-value">{{ unit.rentAmount }} {{ $t('common.currency_jod') }} {{ $t('property.per_month') }}</strong>
              </div>
              <div v-if="unit.status === 'occupied'" class="rent-row">
                <span class="rent-label">{{ $t('owner.property_detail.next_payment') }}</span>
                <strong class="rent-value text-warning">{{ unit.nextPaymentDate }}</strong>
              </div>
              <div v-if="unit.status === 'occupied'" class="rent-row">
                <span class="rent-label">{{ $t('owner.property_detail.rent_start') }}</span>
                <strong class="rent-value">{{ unit.rentStartDate }}</strong>
              </div>
            </div>

            <!-- Tenant Info -->
            <div v-if="unit.tenant" class="tenant-card">
              <div class="tenant-header">
                <div class="tenant-avatar">{{ unit.tenant.name[0] }}</div>
                <div>
                  <p class="tenant-name">{{ unit.tenant.name }}</p>
                  <p class="tenant-phone" dir="ltr">{{ unit.tenant.phone }}</p>
                </div>
              </div>
              <div class="tenant-actions">
                <a :href="`tel:${unit.tenant.phone}`" class="tenant-btn call-btn">
                  📞 {{ $t('owner.property_detail.call') }}
                </a>
                <a :href="`https://wa.me/${unit.tenant.phone.replace(/\D/g,'')}`" target="_blank" class="tenant-btn wa-btn">
                  💬 {{ $t('owner.property_detail.whatsapp') }}
                </a>
              </div>
            </div>
            <div v-else class="empty-tenant">
              <span>{{ $t('owner.property_detail.no_tenant') }}</span>
            </div>

            <!-- Complaints -->
            <div v-if="unit.complaints && unit.complaints.length" class="complaints-section">
              <h4>🔔 {{ $t('owner.property_detail.complaints') }} ({{ unit.complaints.length }})</h4>
              <div v-for="complaint in unit.complaints" :key="complaint.id" class="complaint-item" :class="`complaint-${complaint.status}`">
                <div class="complaint-top">
                  <span class="complaint-type">{{ $t(`owner.property_detail.complaint_${complaint.type}`) }}</span>
                  <span class="complaint-date">{{ complaint.date }}</span>
                </div>
                <p class="complaint-text">{{ complaint.text }}</p>
                <span class="complaint-status-badge">{{ $t(`owner.property_detail.complaint_status_${complaint.status}`) }}</span>
              </div>
            </div>
            <div v-else class="no-complaints">
              ✅ {{ $t('owner.property_detail.no_complaints') }}
            </div>
          </div>
        </div>
      </section>

    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: 'owner',
  middleware: 'owner',
})

const route = useRoute()
const localePath = useLocalePath()
const { t, locale } = useI18n()

useHead({ title: () => t('owner.property_detail.page_title') })

// ── Demo Data ──────────────────────────────────────────────────────────────
const demoProperties: Record<string, any> = {
  default: {
    id: route.params.id,
    name: 'برج النخيل السكني',
    city: 'إربد',
    address: 'شارع الجامعة، بالقرب من بوابة اليرموك',
    image: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=800&auto=format&fit=crop',
    featured: true,
    unitsCount: 4,
    availableUnits: 1,
    occupiedUnits: 3,
    rating: 4.6,
    units: [
      {
        id: 'u1',
        name: 'شقة 101',
        floor: 1,
        bedrooms: 2,
        bathrooms: 1,
        area: 85,
        status: 'occupied',
        rentAmount: 250,
        rentStartDate: '2025-01-01',
        nextPaymentDate: '2026-06-01',
        tenant: {
          name: 'محمد أحمد العبادي',
          phone: '+962791234567',
        },
        complaints: [
          {
            id: 'c1',
            type: 'maintenance',
            text: 'تسريب مياه في الحمام منذ أسبوع',
            date: '2026-04-15',
            status: 'open',
          },
        ],
      },
      {
        id: 'u2',
        name: 'شقة 102',
        floor: 1,
        bedrooms: 3,
        bathrooms: 2,
        area: 120,
        status: 'occupied',
        rentAmount: 380,
        rentStartDate: '2024-09-01',
        nextPaymentDate: '2026-06-01',
        tenant: {
          name: 'سارة خالد الزيود',
          phone: '+962795678901',
        },
        complaints: [],
      },
      {
        id: 'u3',
        name: 'شقة 201',
        floor: 2,
        bedrooms: 2,
        bathrooms: 1,
        area: 90,
        status: 'occupied',
        rentAmount: 270,
        rentStartDate: '2025-03-15',
        nextPaymentDate: '2026-06-15',
        tenant: {
          name: 'يوسف ناصر الحموي',
          phone: '+962799012345',
        },
        complaints: [
          {
            id: 'c2',
            type: 'noise',
            text: 'ضجيج مستمر من الجيران في وقت متأخر من الليل',
            date: '2026-04-28',
            status: 'resolved',
          },
          {
            id: 'c3',
            type: 'maintenance',
            text: 'مشكلة في التمديدات الكهربائية في الصالة',
            date: '2026-05-01',
            status: 'open',
          },
        ],
      },
      {
        id: 'u4',
        name: 'شقة 202',
        floor: 2,
        bedrooms: 1,
        bathrooms: 1,
        area: 55,
        status: 'available',
        rentAmount: 180,
        rentStartDate: null,
        nextPaymentDate: null,
        tenant: null,
        complaints: [],
      },
    ],
  },
}

const property = computed(() => demoProperties.default)
</script>

<style scoped>
.page-header {
  margin-bottom: var(--space-xl);
}

.back-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-cta);
  font-weight: 800;
  font-size: var(--fs-sm);
  margin-bottom: var(--space-lg);
}

.back-arrow {
  font-size: 1.1rem;
}

.property-hero {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: var(--space-xl);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.hero-img {
  width: 100%;
  height: 100%;
  min-height: 220px;
  object-fit: cover;
}

.hero-info {
  padding: var(--space-xl);
}

.hero-info h1 {
  font-size: var(--fs-2xl);
  margin: var(--space-sm) 0;
}

.hero-address {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  margin-bottom: var(--space-lg);
}

.status-pill {
  display: inline-flex;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  padding: 0.25rem 0.75rem;
  font-size: var(--fs-xs);
  font-weight: 800;
}

.status-pill.boosted {
  background: var(--color-cta-light);
  color: var(--color-cta);
}

.hero-stats {
  display: flex;
  gap: var(--space-lg);
  flex-wrap: wrap;
}

.hero-stat {
  display: grid;
  gap: 2px;
  text-align: center;
}

.hero-stat strong {
  font-size: var(--fs-2xl);
  font-weight: 800;
  line-height: 1;
}

.hero-stat span {
  font-size: var(--fs-xs);
  color: var(--color-text-secondary);
  font-weight: 700;
}

.text-success { color: var(--color-success); }
.text-warning { color: var(--color-warning); }
.text-cta { color: var(--color-cta); }

/* Units Section */
.units-section {
  margin-top: var(--space-xl);
}

.section-title {
  font-size: var(--fs-xl);
  margin-bottom: var(--space-lg);
}

.units-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-lg);
}

.unit-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: var(--space-lg);
  transition: box-shadow var(--transition-base);
  border-top: 4px solid var(--color-border);
}

.unit-card.status-occupied {
  border-top-color: var(--color-warning);
}

.unit-card.status-available {
  border-top-color: var(--color-success);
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

.floor-badge {
  font-size: var(--fs-xs);
  color: var(--color-text-secondary);
  font-weight: 700;
}

.unit-status-badge {
  border-radius: var(--radius-full);
  padding: 0.2rem 0.7rem;
  font-size: var(--fs-xs);
  font-weight: 800;
  white-space: nowrap;
}

.badge-occupied {
  background: rgba(245, 158, 11, 0.15);
  color: var(--color-warning);
}

.badge-available {
  background: rgba(16, 185, 129, 0.15);
  color: var(--color-success);
}

.unit-meta {
  display: flex;
  gap: var(--space-md);
  flex-wrap: wrap;
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  font-weight: 700;
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border-light);
}

/* Rent Info */
.rent-info {
  display: grid;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
  padding: var(--space-md);
  background: var(--color-bg);
  border-radius: var(--radius-md);
}

.rent-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.rent-label {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
}

.rent-value {
  font-size: var(--fs-sm);
  font-weight: 800;
  color: var(--color-text-primary);
}

/* Tenant Card */
.tenant-card {
  background: var(--color-bg);
  border-radius: var(--radius-md);
  padding: var(--space-md);
  margin-bottom: var(--space-md);
}

.tenant-header {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.tenant-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: var(--fs-xl);
  font-weight: 800;
  flex-shrink: 0;
}

.tenant-name {
  font-weight: 800;
  font-size: var(--fs-base);
  color: var(--color-text-primary);
}

.tenant-phone {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
}

.tenant-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-sm);
}

.tenant-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  padding: 0.55rem;
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-align: center;
  transition: all var(--transition-fast);
}

.call-btn {
  background: rgba(11, 43, 86, 0.1);
  color: var(--color-primary);
}

.call-btn:hover { background: var(--color-primary); color: #fff; }

.wa-btn {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}

.wa-btn:hover { background: var(--color-success); color: #fff; }

.empty-tenant {
  padding: var(--space-md);
  text-align: center;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  background: var(--color-bg);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-md);
}

/* Complaints */
.complaints-section {
  border-top: 1px solid var(--color-border-light);
  padding-top: var(--space-md);
}

.complaints-section h4 {
  font-size: var(--fs-sm);
  font-weight: 800;
  margin-bottom: var(--space-sm);
  color: var(--color-text-secondary);
}

.complaint-item {
  background: var(--color-bg);
  border-radius: var(--radius-sm);
  padding: var(--space-sm) var(--space-md);
  margin-bottom: var(--space-sm);
  border-right: 3px solid var(--color-border);
}

[dir="ltr"] .complaint-item {
  border-right: none;
  border-left: 3px solid var(--color-border);
}

.complaint-open {
  border-right-color: var(--color-error);
}

[dir="ltr"] .complaint-open {
  border-left-color: var(--color-error);
}

.complaint-resolved {
  border-right-color: var(--color-success);
}

[dir="ltr"] .complaint-resolved {
  border-left-color: var(--color-success);
}

.complaint-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.complaint-type {
  font-weight: 800;
  font-size: var(--fs-sm);
  color: var(--color-text-primary);
}

.complaint-date {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
  direction: ltr;
}

.complaint-text {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-xs);
}

.complaint-status-badge {
  font-size: var(--fs-xs);
  font-weight: 800;
  padding: 0.1rem 0.5rem;
  border-radius: var(--radius-full);
  background: var(--color-border-light);
  color: var(--color-text-secondary);
}

.complaint-open .complaint-status-badge {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}

.complaint-resolved .complaint-status-badge {
  background: rgba(16, 185, 129, 0.12);
  color: var(--color-success);
}

.no-complaints {
  border-top: 1px solid var(--color-border-light);
  padding-top: var(--space-md);
  font-size: var(--fs-sm);
  color: var(--color-success);
  font-weight: 800;
}

/* Responsive */
@media (max-width: 900px) {
  .property-hero {
    grid-template-columns: 1fr;
  }

  .hero-img {
    height: 220px;
  }

  .units-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .hero-stats {
    gap: var(--space-md);
  }

  .tenant-actions {
    grid-template-columns: 1fr;
  }
}
</style>
