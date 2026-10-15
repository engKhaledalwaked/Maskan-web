<template>
  <a v-if="link" :href="link" target="_blank" rel="noopener" class="btn btn-whatsapp" :class="{ 'btn-sm': small }">
    <MaskanIcon name="chat" :size="small ? '16px' : '18px'" />
    {{ $t('owner.plan_add.invite_whatsapp') }}
  </a>
</template>

<script setup lang="ts">
const props = defineProps<{ tenantPhone: string | null; propertyTitle: string; small?: boolean }>()

const { inviteLink } = useTenantInvite()
const link = computed(() => inviteLink(props.tenantPhone, props.propertyTitle))
</script>

<style scoped>
.btn-whatsapp {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  background: #25d366;
  color: #fff;
}
.btn-whatsapp:hover {
  background: #1ebe5a;
  color: #fff;
}
.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: var(--fs-xs);
}
</style>
