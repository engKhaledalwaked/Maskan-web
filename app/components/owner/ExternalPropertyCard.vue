<template>
  <OwnerPropertyCard
    :image="property.photo"
    :title="property.title"
    :subtitle="subtitle"
    :metrics="[
      {
        label: property.rentPeriod ? $t(`owner.rental.${property.rentPeriod}`) : $t('owner.external.rent'),
        value: property.rentAmount !== null ? formatPrice(property.rentAmount) : '—',
      },
      {
        label: $t('owner.external.next_payment'),
        value: property.nextPaymentDate ? formatDate(property.nextPaymentDate) : '—',
      },
    ]"
  >
    <template #pills>
      <StatusPill :tone="tenantTone">{{ $t(`owner.external.tenant_${property.tenantStatus}`) }}</StatusPill>
      <StatusPill v-if="property.buildingId" tone="info">{{ $t('owner.external.listed') }}</StatusPill>
      <StatusPill tone="neutral">{{ $t('owner.external.outside_maskan') }}</StatusPill>
    </template>

    <p v-if="property.tenantPhone" class="tenant-line">
      {{ $t('owner.external.tenant_phone') }}: <bdi dir="ltr">{{ property.tenantPhone }}</bdi>
    </p>

    <template #actions>
      <WhatsAppInviteButton
        v-if="property.tenantStatus === 'invited'"
        :tenant-phone="property.tenantPhone"
        :property-title="property.title"
        small
      />
      <button
        v-if="canPublish"
        type="button"
        class="btn btn-secondary btn-sm"
        :disabled="busy"
        @click="emit('publish', property)"
      >
        {{ $t('owner.plan_add.add_as_listing') }}
      </button>
      <NuxtLink v-if="property.buildingId" :to="localePath('/owner/listings')" class="btn btn-ghost btn-sm">
        {{ $t('owner.external.view_listing') }}
      </NuxtLink>
      <button type="button" class="btn btn-ghost btn-sm remove-btn" :disabled="busy" @click="emit('remove', property)">
        {{ $t('owner.external.remove') }}
      </button>
    </template>
  </OwnerPropertyCard>
</template>

<script setup lang="ts">
export interface ExternalProperty {
  id: string
  title: string
  category: string
  city: string | null
  address: string | null
  photo: string
  rentAmount: number | null
  rentPeriod: 'daily' | 'weekly' | 'monthly' | null
  rentStartDate: string | null
  nextPaymentDate: string | null
  tenantPhone: string | null
  tenantStatus: 'none' | 'invited' | 'pending' | 'confirmed' | 'declined'
  buildingId: string | null
}

const props = defineProps<{ property: ExternalProperty; busy?: boolean }>()
const emit = defineEmits<{ publish: [property: ExternalProperty]; remove: [property: ExternalProperty] }>()

const localePath = useLocalePath()
const { formatPrice, formatDate } = useUtils()

const subtitle = computed(() => [props.property.city, props.property.address].filter(Boolean).join(' - '))
const canPublish = computed(
  () => !props.property.buildingId && ['none', 'declined'].includes(props.property.tenantStatus),
)
const TENANT_TONES = {
  none: 'neutral',
  invited: 'info',
  pending: 'warning',
  confirmed: 'success',
  declined: 'danger',
} as const
const tenantTone = computed(() => TENANT_TONES[props.property.tenantStatus])
</script>

<style scoped>
.tenant-line {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}
.remove-btn {
  margin-inline-start: auto;
  color: var(--color-error);
}
</style>
