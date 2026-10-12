<template>
  <Teleport to="body">
    <div v-if="modelValue" class="modal-overlay" @click.self="close" @keydown.esc="close">
      <section
        class="modal-content privacy-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-dialog-title"
      >
        <button type="button" autofocus class="modal-close" :aria-label="$t('common.close')" @click="close">✕</button>
        <h2 id="privacy-dialog-title" class="modal-title">{{ $t('account_page.privacy') }}</h2>
        <p>{{ $t('account_page.privacy_summary') }}</p>
        <ul>
          <li>{{ $t('account_page.privacy_identity') }}</li>
          <li>{{ $t('account_page.privacy_contact') }}</li>
          <li>{{ $t('account_page.privacy_control') }}</li>
        </ul>
        <a class="btn btn-secondary btn-block" href="mailto:privacy@maskan.app">privacy@maskan.app</a>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.modal-title {
  font-size: var(--fs-xl);
  font-weight: 700;
  text-align: center;
  margin-bottom: var(--space-xl);
  color: var(--color-text-primary);
}
.privacy-dialog {
  max-width: 520px;
}
.privacy-dialog p,
.privacy-dialog li {
  color: var(--color-text-secondary);
  line-height: 1.75;
}
.privacy-dialog ul {
  display: grid;
  gap: var(--space-sm);
  margin: 0 0 var(--space-xl);
  padding-inline-start: 1.25rem;
}
</style>
