<template>
  <div class="default-layout">
    <AppNavbar />
    <main class="main-content">
      <slot />
    </main>
    <CommonAppFooter />

    <nav class="default-bottom-nav" :aria-label="$t('nav.tenant_navigation')">
      <NuxtLink :to="localePath('/home')" class="default-bottom-link" :class="{ active: isHomeActive }">
        <MaskanIcon name="home" size="24px" />
        <span>{{ $t('nav.home') }}</span>
      </NuxtLink>
      <NuxtLink :to="`${localePath('/home')}#categories`" class="default-bottom-link" :class="{ active: isBrowseActive }">
        <MaskanIcon name="search" size="24px" />
        <span>{{ $t('nav.browse') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/bookings')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="calendar" size="24px" />
        <span>{{ $t('booking.my_bookings') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/favorites')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="heart" size="24px" />
        <span>{{ $t('nav.favorites') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/account')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="account" size="24px" />
        <span>{{ $t('nav.account') }}</span>
      </NuxtLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
const { locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const isBrowseActive = computed(() => route.path.includes('/properties/') || route.hash === '#categories')
const isHomeActive = computed(() => route.path.endsWith('/home') && !route.hash)

useHead({
  htmlAttrs: {
    dir: () => locale.value === 'ar' ? 'rtl' : 'ltr',
    lang: () => locale.value,
  },
})
</script>

<style scoped>
.default-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding-top: calc(var(--navbar-height) + var(--space-xl));
}

.default-bottom-nav {
  display: none;
}

@media (max-width: 768px) {
  .main-content {
    padding-bottom: calc(78px + var(--space-lg));
  }

  .default-layout :deep(.app-footer) {
    display: none;
  }

  .default-bottom-nav {
    position: fixed;
    left: var(--space-md);
    right: var(--space-md);
    bottom: var(--space-md);
    z-index: 1000;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: var(--space-xs);
    padding: var(--space-xs);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .default-bottom-link {
    min-height: 58px;
    border-radius: var(--radius-md);
    display: grid;
    place-items: center;
    gap: 2px;
    color: var(--color-text-secondary);
    font-size: 0.68rem;
    font-weight: 800;
    text-align: center;
  }

  .default-bottom-link.active {
    background: var(--color-cta-light);
    color: var(--color-cta);
  }
}
</style>
