<template>
  <div class="information-grid">
    <section class="detail-surface info-card">
      <div class="info-card__heading">
        <span class="info-card__icon"><MaskanIcon name="map" size="24px" /></span>
        <div>
          <h2>{{ $t('property.approx_location_title') }}</h2>
          <p>
            <bdi>{{ approximateLocation }}</bdi>
          </p>
        </div>
      </div>
      <div class="map-placeholder" aria-hidden="true">
        <span class="map-pin"><MaskanIcon name="location" mode="dark" size="24px" /></span>
      </div>
      <p class="info-card__note">{{ $t('property.approx_location_desc') }}</p>
      <a class="text-link" :href="mapSearchHref" target="_blank" rel="noopener">
        {{ $t('property.open_in_maps') }}
      </a>
    </section>

    <section class="detail-surface info-card">
      <div class="info-card__heading">
        <span class="info-card__icon"><MaskanIcon name="document" size="24px" /></span>
        <div>
          <h2>{{ $t('property.policies_title') }}</h2>
          <p>{{ $t('property.policies_intro') }}</p>
        </div>
      </div>
      <ul class="policy-list">
        <li><MaskanIcon name="check" size="18px" />{{ $t('property.policy_request') }}</li>
        <li><MaskanIcon name="check" size="18px" />{{ $t('property.policy_confirmation') }}</li>
        <li><MaskanIcon name="wallet" size="18px" />{{ $t('property.fees_disclosure') }}</li>
        <li><MaskanIcon name="document" size="18px" />{{ $t('property.bills_disclosure') }}</li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { Property } from '~/types'

const props = defineProps<{ location: Property['location'] }>()

const { locale } = useI18n()

const approximateLocation = computed(() => {
  const location = props.location as any
  if (typeof location === 'string') return location
  return [location.district, location.city].filter(Boolean).join(locale.value === 'ar' ? '، ' : ', ')
})
const mapSearchHref = computed(
  () => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(approximateLocation.value)}`,
)
</script>

<style scoped>
.information-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-lg);
}
.detail-surface {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
.info-card {
  padding: var(--space-lg);
}
.info-card h2 {
  margin: 0 0 var(--space-sm);
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
}
.info-card__heading {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
}
.info-card__heading h2 {
  margin-bottom: 0.15rem;
}
.info-card__heading p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.6;
}
.info-card__icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: var(--radius-md);
  background: var(--color-cta-light);
}

.map-placeholder {
  position: relative;
  min-height: 145px;
  margin: var(--space-md) 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: #e7edf1;
  background-image:
    linear-gradient(
      35deg,
      transparent 46%,
      rgba(255, 255, 255, 0.9) 47%,
      rgba(255, 255, 255, 0.9) 52%,
      transparent 53%
    ),
    linear-gradient(
      120deg,
      transparent 44%,
      rgba(168, 187, 201, 0.7) 45%,
      rgba(168, 187, 201, 0.7) 49%,
      transparent 50%
    );
  background-size:
    90px 70px,
    120px 95px;
}
[data-theme='dark'] .map-placeholder {
  background-color: #182432;
  background-image:
    linear-gradient(35deg, transparent 46%, rgba(49, 68, 87, 0.8) 47%, rgba(49, 68, 87, 0.8) 52%, transparent 53%),
    linear-gradient(120deg, transparent 44%, rgba(22, 37, 52, 0.9) 45%, rgba(22, 37, 52, 0.9) 49%, transparent 50%);
}
.map-pin {
  position: absolute;
  inset: 50% auto auto 50%;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 5px solid rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  background: var(--color-cta);
  box-shadow: var(--shadow-md);
  transform: translate(-50%, -50%);
}
.info-card__note {
  margin: 0 0 var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.6;
}
.text-link {
  color: var(--color-primary);
  font-size: var(--fs-sm);
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.policy-list {
  display: grid;
  gap: var(--space-sm);
  margin: var(--space-lg) 0 0;
  padding: 0;
  list-style: none;
}
.policy-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-xs);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}

@media (max-width: 980px) {
  .information-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .detail-surface {
    border-radius: var(--radius-md);
  }
  .info-card {
    padding: var(--space-md);
  }
}
</style>
