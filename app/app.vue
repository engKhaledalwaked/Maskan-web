<template>
  <div id="maskan-app">
    <NuxtLayout>
      <NuxtPage :page-key="route => route.path" />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
const { initTheme } = useTheme()

useHead({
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
