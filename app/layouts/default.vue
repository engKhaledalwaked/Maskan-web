<template>
  <div class="default-layout" :class="{ 'default-layout--property': isPropertyDetails }">
    <AppNavbar />
    <main class="main-content">
      <ShowcaseBanner />
      <slot />
      <RentalConfirmDialog />
    </main>
    <AppFooter />

    <nav v-if="!isPropertyDetails" class="default-bottom-nav" :aria-label="$t('nav.tenant_navigation')">
      <NuxtLink :to="localePath('/home')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="home" size="24px" />
        <span>{{ $t('nav.home') }}</span>
      </NuxtLink>
      <NuxtLink
        :to="localePath('/explore')"
        class="default-bottom-link"
        :class="{ active: isExploreActive }"
        :aria-current="isExploreActive ? 'page' : undefined"
      >
        <MaskanIcon name="search" size="24px" />
        <span>{{ $t('nav.browse') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/favorites')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="heart" size="24px" />
        <span>{{ $t('nav.favorites') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/bookings')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="calendar" size="24px" />
        <span>{{ $t('booking.my_bookings') }}</span>
      </NuxtLink>
      <NuxtLink :to="localePath('/account')" class="default-bottom-link" active-class="active">
        <MaskanIcon name="account" size="24px" />
        <span>{{ $t('nav.account') }}</span>
      </NuxtLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
const localePath = useLocalePath()
const route = useRoute()
const isPropertyDetails = computed(() => /\/property\/[^/]+\/?$/.test(route.path))
const isExploreActive = computed(() => /\/explore\/?$/.test(route.path) || route.path.includes('/properties/'))
</script>

<style scoped>
.default-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding-top: calc(var(--navbar-total-height) + var(--space-xl));
}

.default-bottom-nav {
  display: none;
}

@media (max-width: 768px) {
  .main-content {
    padding-bottom: calc(82px + var(--space-lg) + env(safe-area-inset-bottom));
  }

  .default-layout :deep(.app-footer) {
    display: none;
  }

  .default-bottom-nav {
    position: fixed;
    left: max(var(--space-md), env(safe-area-inset-left));
    right: max(var(--space-md), env(safe-area-inset-right));
    bottom: max(var(--space-sm), env(safe-area-inset-bottom));
    z-index: 1000;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: var(--space-xs);
    padding: var(--space-xs);
    background: color-mix(in srgb, var(--color-surface-raised) 94%, transparent);
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }

  .default-bottom-link {
    min-height: 58px;
    border-radius: var(--radius-md);
    display: grid;
    place-items: center;
    gap: 2px;
    color: var(--color-text-secondary);
    font-size: 0.64rem;
    font-weight: 800;
    text-align: center;
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .default-bottom-link.active {
    background: var(--color-cta-light);
    color: var(--color-cta-text);
  }

  .default-layout--property .main-content {
    padding-bottom: calc(88px + env(safe-area-inset-bottom));
  }

  .default-layout--property :deep(.mobile-booking-bar) {
    bottom: max(var(--space-md), env(safe-area-inset-bottom)) !important;
  }
}
</style>
