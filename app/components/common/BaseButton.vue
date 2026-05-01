<template>
  <component
    :is="component"
    :to="to"
    :href="href"
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'base-button',
      `base-button--${variant}`,
      `base-button--${size}`,
      { 'base-button--block': block, 'base-button--loading': loading }
    ]"
    @click="!disabled && !loading && $emit('click', $event)"
  >
    <span v-if="loading" class="base-button__loader"></span>
    <span :class="{ 'base-button__content--hidden': loading }">
      <slot />
    </span>
  </component>
</template>

<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  block?: boolean
  disabled?: boolean
  loading?: boolean
  to?: string
  href?: string
  type?: 'button' | 'submit' | 'reset'
}

withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  block: false,
  disabled: false,
  loading: false,
  type: 'button',
})

defineEmits<{ click: [event: MouseEvent] }>()

const component = computed(() => {
  const props = useProps()
  if (props.to) return resolveComponent('NuxtLink')
  if (props.href) return 'a'
  return 'button'
})
</script>

<style scoped>
.base-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  font-family: inherit;
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
  cursor: pointer;
  text-decoration: none;
  position: relative;
  border: none;
}

.base-button:disabled,
.base-button--loading {
  opacity: 0.6;
  cursor: not-allowed;
}

.base-button--primary {
  background: var(--color-cta);
  color: #fff;
}

.base-button--secondary {
  background: transparent;
  color: var(--color-primary);
  border: 2px solid var(--color-primary);
}

.base-button--ghost {
  background: transparent;
  color: var(--color-text-secondary);
}

.base-button--danger {
  background: var(--color-error);
  color: #fff;
}

.base-button--sm {
  padding: 0.5rem 1rem;
  font-size: var(--fs-sm);
}

.base-button--md {
  padding: 0.75rem 1.5rem;
  font-size: var(--fs-base);
}

.base-button--lg {
  padding: 1rem 2rem;
  font-size: var(--fs-md);
}

.base-button--block {
  width: 100%;
}

.base-button__loader {
  position: absolute;
  width: 18px;
  height: 18px;
  border: 2px solid transparent;
  border-top-color: currentColor;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.base-button__content--hidden {
  visibility: hidden;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>