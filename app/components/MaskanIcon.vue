<template>
  <img class="maskan-icon" :src="iconSrc" alt="" aria-hidden="true" draggable="false" />
</template>

<script setup lang="ts">
const iconIds: Record<string, number> = {
  home: 1,
  building: 2,
  bed: 3,
  student: 4,
  search: 5,
  filter: 6,
  location: 7,
  map: 8,
  calendar: 9,
  check: 10,
  tag: 11,
  arrows: 12,
  wallet: 13,
  shield: 14,
  heart: 15,
  chat: 16,
  phone: 17,
  bell: 18,
  account: 19,
  owner: 20,
  addHome: 21,
  editHome: 22,
  image: 23,
  document: 24,
  identity: 25,
  stats: 26,
  review: 27,
  wifi: 28,
  parking: 29,
  ac: 30,
  elevator: 31,
  pets: 32,
  settings: 33,
  globe: 34,
  theme: 35,
  support: 36,
}

const props = withDefaults(
  defineProps<{
    name?: keyof typeof iconIds | string
    mode?: 'auto' | 'light' | 'dark'
    size?: string
  }>(),
  {
    name: 'home',
    mode: 'auto',
    size: '32px',
  },
)

const { theme } = useTheme()

const iconSrc = computed(() => {
  const iconMode = props.mode === 'auto' ? theme.value : props.mode
  const iconId = iconIds[props.name] ?? iconIds.home

  return `/images/maskan/icons/${iconMode}/${iconId}.svg`
})
</script>

<style scoped>
.maskan-icon {
  width: v-bind(size);
  height: v-bind(size);
  display: inline-block;
  object-fit: contain;
  flex: 0 0 auto;
  user-select: none;
}
</style>
