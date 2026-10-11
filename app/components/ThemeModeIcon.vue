<template>
  <img
    class="theme-mode-icon"
    :class="`theme-mode-icon--${activeMode}`"
    :src="iconSrc"
    alt=""
    aria-hidden="true"
    draggable="false"
  />
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    mode?: 'current' | 'light' | 'dark'
    size?: string
  }>(),
  {
    mode: 'current',
    size: '24px',
  },
)

const { theme } = useTheme()

const activeMode = computed(() => (props.mode === 'current' ? theme.value : props.mode))

const iconSrc = computed(() =>
  activeMode.value === 'dark' ? '/images/maskan/dark_mode_icon.png' : '/images/maskan/light_mode_icon.png',
)
</script>

<style scoped>
.theme-mode-icon {
  width: v-bind(size);
  height: v-bind(size);
  max-width: none;
  display: inline-block;
  object-fit: contain;
  flex: 0 0 auto;
  user-select: none;
}

.theme-mode-icon--dark {
  transform: scale(0.86);
}
</style>
