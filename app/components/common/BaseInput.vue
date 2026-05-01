<template>
  <div class="base-input" :class="{ 'base-input--error': error }">
    <label v-if="label" :for="inputId" class="base-input__label">
      {{ label }}
      <span v-if="required" class="base-input__required">*</span>
    </label>
    <div class="base-input__wrapper">
      <span v-if="$slots.prefix" class="base-input__prefix">
        <slot name="prefix" />
      </span>
      <input
        :id="inputId"
        v-bind="$attrs"
        :value="modelValue"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :class="['base-input__field', { 'base-input__field--has-prefix': $slots.prefix, 'base-input__field--has-suffix': $slots.suffix }]"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        @blur="$emit('blur', $event)"
        @focus="$emit('focus', $event)"
      />
      <span v-if="$slots.suffix" class="base-input__suffix">
        <slot name="suffix" />
      </span>
    </div>
    <p v-if="error" class="base-input__error">{{ error }}</p>
    <p v-else-if="hint" class="base-input__hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue?: string | number
  label?: string
  type?: string
  placeholder?: string
  error?: string
  hint?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  id?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  disabled: false,
  readonly: false,
  required: false,
})

defineEmits<{
  'update:modelValue': [value: string]
  blur: [event: FocusEvent]
  focus: [event: FocusEvent]
}>()

const inputId = computed(() => props.id || `input-${Math.random().toString(36).slice(2, 9)}`)
</script>

<style scoped>
.base-input {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.base-input__label {
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--color-text-primary);
}

.base-input__required {
  color: var(--color-error);
  margin-right: 2px;
}

.base-input__wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.base-input__field {
  width: 100%;
  padding: 0.85rem 1rem;
  background: var(--color-surface);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  font-size: var(--fs-base);
  transition: all var(--transition-fast);
}

.base-input__field:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(11, 43, 86, 0.1);
}

.base-input__field::placeholder {
  color: var(--color-text-tertiary);
}

.base-input__field:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.base-input--error .base-input__field {
  border-color: var(--color-error);
}

.base-input__error {
  font-size: var(--fs-xs);
  color: var(--color-error);
}

.base-input__hint {
  font-size: var(--fs-xs);
  color: var(--color-text-tertiary);
}

.base-input__prefix,
.base-input__suffix {
  position: absolute;
  display: flex;
  align-items: center;
  color: var(--color-text-tertiary);
}

.base-input__prefix {
  right: var(--space-md);
}

.base-input__suffix {
  left: var(--space-md);
}

.base-input__field--has-prefix {
  padding-right: 2.5rem;
}

.base-input__field--has-suffix {
  padding-left: 2.5rem;
}
</style>