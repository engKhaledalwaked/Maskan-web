<template>
  <section class="detail-surface host-card">
    <div class="host-card__header">
      <span class="host-avatar"><MaskanIcon name="owner" mode="dark" size="25px" /></span>
      <div>
        <p>{{ $t('property.host_title') }}</p>
        <h2>
          {{ demo ? $t('property.demo_host') : host?.name || $t('property.host_name_unavailable') }}
        </h2>
      </div>
    </div>
    <p v-if="demo" class="host-verification">
      <MaskanIcon name="shield" size="19px" />
      {{ $t('property.demo_host') }}
    </p>
    <p v-else-if="host?.verified" class="host-verification is-verified">
      <MaskanIcon name="shield" size="19px" />
      {{ $t('property.verified_host') }}
    </p>
    <p v-else class="host-verification">
      <MaskanIcon name="shield" size="19px" />
      {{ $t('property.verification_unavailable') }}
    </p>
    <p v-if="memberSince && !demo" class="host-since">
      {{ $t('property.host_since', { year: memberSince }) }}
    </p>

    <div class="contact-actions">
      <template v-if="!demo">
        <a v-if="phoneHref" class="btn btn-secondary" :href="phoneHref">
          <MaskanIcon name="phone" size="19px" />
          {{ $t('property.call_host') }}
        </a>
        <a v-if="whatsappHref" class="btn btn-ghost" :href="whatsappHref" target="_blank" rel="noopener">
          <MaskanIcon name="chat" size="19px" />
          {{ $t('property.whatsapp_host') }}
        </a>
      </template>
      <button v-else type="button" class="btn btn-secondary" disabled>
        {{ $t('property.contact_disabled_demo') }}
      </button>
    </div>

    <a class="report-link" :href="reportHref">
      <MaskanIcon name="support" size="17px" />
      {{ $t('property.report_listing') }}
    </a>
  </section>
</template>

<script setup lang="ts">
export interface PropertyHost {
  name: string
  verified: boolean
  memberSince: string | null
}

const props = defineProps<{
  host: PropertyHost | null
  propertyId: string
  propertyName?: string
  contactPhone?: string
  demo?: boolean
}>()

const { locale, t } = useI18n()

const phoneHref = computed(() => (!props.demo && props.contactPhone ? `tel:${props.contactPhone}` : ''))
const whatsappHref = computed(() => {
  if (props.demo) return ''
  const phone = props.contactPhone?.replace(/[^0-9]/g, '')
  return phone ? `https://wa.me/${phone}` : ''
})
const memberSince = computed(() => {
  if (!props.host?.memberSince) return ''
  const date = new Date(props.host.memberSince)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-JO' : 'en-GB', { year: 'numeric' }).format(date)
})
const reportHref = computed(() => {
  const pageUrl = import.meta.client ? window.location.href : `/property/${props.propertyId}`
  const subject = t('property.report_email_subject', { property: props.propertyName || props.propertyId })
  const body = t('property.report_email_body', { url: pageUrl })
  return `mailto:support@maskan.app?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
})
</script>

<style scoped>
.host-card {
  padding: var(--space-lg);
}
.host-card__header {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}
.host-avatar {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--color-primary);
}
.host-card__header p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.host-card__header h2 {
  margin: 0.1rem 0 0;
  color: var(--color-text-primary);
  font-size: var(--fs-md);
}
.host-verification {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: var(--space-md) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.host-verification.is-verified {
  color: var(--color-success);
}
.host-since {
  margin: var(--space-xs) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.contact-actions {
  display: grid;
  gap: var(--space-xs);
  margin-top: var(--space-md);
}
.contact-actions .btn {
  width: 100%;
}
.report-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  width: 100%;
  margin-top: var(--space-md);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
