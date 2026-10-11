<template>
  <div id="maskan-app">
    <NuxtLayout>
      <NuxtPage :page-key="(route) => route.path" />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
const { locale } = useI18n()
const { theme, initTheme } = useTheme()

const documentDirection = computed(() => (locale.value === 'ar' ? 'rtl' : 'ltr'))
const browserThemeColor = computed(() => (theme.value === 'dark' ? '#0C1420' : '#0B2B56'))

useHead({
  htmlAttrs: {
    dir: documentDirection,
    lang: locale,
  },
  meta: [
    { name: 'theme-color', content: browserThemeColor },
    { name: 'color-scheme', content: () => (theme.value === 'dark' ? 'dark' : 'light') },
  ],
  script: [
    {
      innerHTML: `try{var t=localStorage.getItem('maskan_theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t)}catch(e){}`,
      tagPosition: 'head',
    },
  ],
})

onMounted(() => {
  initTheme()
})
</script>
