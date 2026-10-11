<template>
  <input
    type="text"
    :inputmode="allowDecimal ? 'decimal' : 'numeric'"
    dir="ltr"
    :value="displayValue"
    @input="handleInput"
  />
</template>

<script setup lang="ts">
import { sanitizeLocalizedNumberInput } from '~~/shared/numericInput'

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    allowDecimal?: boolean
  }>(),
  {
    modelValue: '',
    allowDecimal: true,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const displayValue = computed(() =>
  sanitizeLocalizedNumberInput(props.modelValue, {
    allowDecimal: props.allowDecimal,
  }),
)

function handleInput(event: Event) {
  const input = event.target as HTMLInputElement
  const normalized = sanitizeLocalizedNumberInput(input.value, {
    allowDecimal: props.allowDecimal,
  })

  input.value = normalized
  emit('update:modelValue', normalized)
}
</script>
