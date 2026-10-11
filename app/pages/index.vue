<template>
  <div class="welcome-page">
    <!-- Navbar -->
    <nav class="welcome-nav" id="welcome-navbar">
      <div class="container welcome-nav-inner">
        <span class="welcome-nav-logo">
          <BrandLogo size="38px" />
          {{ $t('app.name') }}
        </span>
        <div class="welcome-nav-actions">
          <NuxtLink :to="localePath(isAuthenticated ? '/home' : '/auth/login')" class="welcome-login-link">
            {{ isAuthenticated ? $t('nav.home') : $t('nav.login') }}
          </NuxtLink>
          <button
            class="btn-ghost welcome-nav-btn"
            @click="toggleLocale"
            :aria-label="locale === 'ar' ? $t('common.switch_to_english') : $t('common.switch_to_arabic')"
            id="welcome-lang-toggle"
          >
            {{ locale === 'ar' ? 'EN' : 'ع' }}
          </button>
          <button
            class="btn-ghost welcome-nav-btn"
            @click="toggleTheme"
            :aria-label="$t('common.toggle_theme')"
            id="welcome-theme-toggle"
          >
            <ThemeModeIcon size="30px" />
          </button>
        </div>
      </div>
    </nav>

    <!-- Hero Section -->
    <section class="hero" id="hero-section">
      <div class="hero-bg">
        <picture>
          <source srcset="/images/hero.webp" type="image/webp" />
          <img src="/images/hero.png" :alt="$t('app.name')" class="hero-bg-image" width="1024" height="1024" />
        </picture>
        <div class="hero-overlay"></div>
      </div>
      <div class="hero-content container">
        <div class="hero-text" :class="{ 'animate-fade-in-up': mounted }">
          <h1 class="hero-title" id="hero-title">{{ $t('welcome.title') }}</h1>
          <p class="hero-subtitle" id="hero-subtitle">{{ $t('welcome.subtitle') }}</p>
          <div class="hero-actions">
            <NuxtLink :to="localePath('/home')" class="btn btn-primary btn-lg" id="cta-tenant">
              {{ $t('welcome.cta_tenant') }}
            </NuxtLink>
            <NuxtLink
              :to="localePath('/auth/host-login')"
              class="btn btn-secondary btn-lg hero-btn-secondary"
              id="cta-host"
            >
              {{ $t('welcome.cta_host') }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="features" id="features-section">
      <div class="container">
        <h2 class="features-title">{{ $t('welcome.features_title') }}</h2>
        <div class="features-grid">
          <div
            class="feature-card"
            v-for="(feature, i) in features"
            :key="i"
            :style="{ animationDelay: `${i * 0.15}s` }"
            :class="{ 'animate-fade-in-up': mounted }"
          >
            <div class="feature-icon">
              <MaskanIcon :name="feature.icon" size="46px" />
            </div>
            <h3 class="feature-card-title">{{ $t(feature.title) }}</h3>
            <p class="feature-card-desc">{{ $t(feature.desc) }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories Preview -->
    <section class="categories-preview" id="categories-section">
      <div class="container">
        <h2 class="features-title">{{ $t('welcome.feature_3_title') }}</h2>
        <div class="categories-row">
          <NuxtLink
            class="category-card"
            v-for="cat in categories"
            :key="cat.key"
            :to="localePath(`/properties/${cat.key}`)"
          >
            <img :src="cat.image" :alt="$t(cat.label)" class="category-card-image" loading="lazy" />
            <div class="category-card-overlay">
              <span class="category-card-icon">
                <MaskanIcon :name="cat.icon" mode="light" size="40px" />
              </span>
              <span class="category-card-title">{{ $t(cat.label) }}</span>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="welcome-footer" id="footer">
      <div class="container welcome-footer-inner">
        <span class="welcome-footer-logo">
          <BrandLogo size="32px" />
          {{ $t('app.name') }}
        </span>
        <span class="welcome-footer-copy">© {{ new Date().getFullYear() }} {{ $t('app.name') }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: false,
})

const { locale, setLocale, t } = useI18n()
const localePath = useLocalePath()
const { toggleTheme } = useTheme()
const { isAuthenticated } = useAuth()
const mounted = ref(false)

useHead({
  title: () => `${t('app.name')} — ${t('welcome.title')}`,
  meta: [{ name: 'description', content: () => t('welcome.subtitle') }],
})

const toggleLocale = () => {
  const newLocale = locale.value === 'ar' ? 'en' : 'ar'
  void setLocale(newLocale)
}

const features = [
  { icon: 'search', title: 'welcome.feature_1_title', desc: 'welcome.feature_1_desc' },
  { icon: 'shield', title: 'welcome.feature_2_title', desc: 'welcome.feature_2_desc' },
  { icon: 'building', title: 'welcome.feature_3_title', desc: 'welcome.feature_3_desc' },
]

const categories = [
  { key: 'tourist', icon: 'bed', label: 'categories.tourist', image: '/images/sections/tourist-apartments-rooms.webp' },
  { key: 'student', icon: 'student', label: 'categories.student', image: '/images/sections/student-housing.webp' },
  {
    key: 'residential',
    icon: 'building',
    label: 'categories.residential',
    image: '/images/sections/residential-apartments.webp',
  },
]

onMounted(() => {
  setTimeout(() => {
    mounted.value = true
  }, 100)
})
</script>

<style scoped>
.welcome-page {
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-bg);
  overflow-x: hidden;
}

/* ── Welcome Navbar ── */
.welcome-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: rgba(11, 43, 86, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-top: env(safe-area-inset-top);
}

[data-theme='dark'] .welcome-nav {
  background: color-mix(in srgb, var(--color-surface-raised) 92%, transparent);
  border-bottom-color: var(--color-border-light);
}

.welcome-nav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--navbar-height);
  padding-left: max(var(--space-lg), env(safe-area-inset-left));
  padding-right: max(var(--space-lg), env(safe-area-inset-right));
}

.welcome-nav-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--fs-xl);
  font-weight: 800;
  color: #ffffff;
  min-width: 0;
  max-width: 52vw;
  white-space: nowrap;
}

[data-theme='dark'] .welcome-nav-logo {
  color: #ffffff;
}

.welcome-nav-actions {
  align-items: center;
  display: flex;
  gap: var(--space-sm);
}

.welcome-login-link {
  color: #fff;
  font-size: var(--fs-sm);
  font-weight: 800;
  padding: 0.45rem 0.75rem;
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.1);
}
.welcome-login-link:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.2);
}

.welcome-nav-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.9);
  background: rgba(255, 255, 255, 0.1);
  font-weight: 700;
  font-size: 0.95rem;
  transition: all var(--transition-fast);
}

.welcome-nav-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

[data-theme='dark'] .welcome-nav-btn {
  color: var(--color-text-primary);
  background: var(--color-surface-hover);
}

/* ── Hero ── */
.hero {
  position: relative;
  min-height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: calc(var(--navbar-total-height) + var(--space-2xl)) 0 var(--space-2xl);
}

.hero-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.hero-bg picture {
  display: block;
  height: 100%;
  width: 100%;
}

.hero-bg-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to left,
    rgba(7, 29, 59, 0.96) 0%,
    rgba(11, 43, 86, 0.82) 48%,
    rgba(11, 43, 86, 0.4) 100%
  );
}

[dir='ltr'] .hero-overlay {
  background: linear-gradient(
    to right,
    rgba(7, 29, 59, 0.96) 0%,
    rgba(11, 43, 86, 0.82) 48%,
    rgba(11, 43, 86, 0.4) 100%
  );
}

[data-theme='dark'] .hero-overlay {
  background: linear-gradient(
    to left,
    rgba(7, 14, 24, 0.97) 0%,
    rgba(11, 19, 32, 0.88) 50%,
    rgba(11, 19, 32, 0.5) 100%
  );
}

[dir='ltr'][data-theme='dark'] .hero-overlay {
  background: linear-gradient(
    to right,
    rgba(7, 14, 24, 0.97) 0%,
    rgba(11, 19, 32, 0.88) 50%,
    rgba(11, 19, 32, 0.5) 100%
  );
}

.hero-content {
  position: relative;
  z-index: 1;
  text-align: start;
  width: 100%;
}

.hero-text {
  max-width: 680px;
  opacity: 0;
}

.hero-title {
  font-size: clamp(2rem, 5vw, var(--fs-4xl));
  font-weight: 800;
  color: #ffffff;
  margin-bottom: var(--space-lg);
  line-height: 1.3;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.24);
  overflow-wrap: anywhere;
}

.hero-subtitle {
  font-size: clamp(1rem, 2.5vw, var(--fs-lg));
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: var(--space-2xl);
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.hero-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-md);
}

.hero-btn-secondary {
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.5);
}

.hero-btn-secondary:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: #ffffff;
  color: #ffffff;
}

@media (min-width: 600px) {
  .hero-actions {
    flex-direction: row;
    justify-content: flex-start;
  }
}

@media (max-width: 599px) {
  .welcome-nav-inner {
    padding-left: max(var(--space-md), env(safe-area-inset-left));
    padding-right: max(var(--space-md), env(safe-area-inset-right));
  }

  .welcome-nav-actions {
    gap: 0.35rem;
  }

  .welcome-login-link {
    padding-inline: 0.6rem;
    font-size: var(--fs-xs);
  }

  .welcome-nav-logo {
    font-size: var(--fs-lg);
  }

  .hero {
    align-items: center;
  }

  .hero-content {
    padding-inline: var(--space-md);
  }

  .hero-title {
    font-size: clamp(1.75rem, 9vw, 2.35rem);
  }

  .hero-subtitle {
    font-size: var(--fs-base);
    margin-bottom: var(--space-xl);
  }

  .hero-actions {
    width: 100%;
    align-items: stretch;
  }

  .hero-actions .btn {
    width: min(100%, 330px);
  }
}

/* ── Features ── */
.features {
  padding: var(--space-3xl) 0;
  background: var(--color-bg);
}

.features-title {
  text-align: center;
  font-size: var(--fs-2xl);
  font-weight: 800;
  color: var(--color-text-primary);
  margin-bottom: var(--space-2xl);
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--space-xl);
}

.feature-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: var(--space-2xl);
  text-align: center;
  box-shadow: var(--shadow-card);
  border: 1px solid var(--color-border-light);
  transition: all var(--transition-base);
  opacity: 0;
}

.feature-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.feature-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 70px;
  height: 70px;
  border-radius: var(--radius-lg);
  background: var(--color-bg);
  margin-bottom: var(--space-md);
}

.feature-card-title {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--color-text-primary);
  margin-bottom: var(--space-sm);
}

.feature-card-desc {
  font-size: var(--fs-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

/* ── Categories Preview ── */
.categories-preview {
  padding: var(--space-2xl) 0 var(--space-3xl);
  background: var(--color-bg);
}

/* ── Footer ── */
.welcome-footer {
  background: var(--color-primary);
  padding: var(--space-xl) 0;
}

[data-theme='dark'] .welcome-footer {
  background: var(--color-surface-raised);
  border-top: 1px solid var(--color-border);
}

.welcome-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
}

.welcome-footer-logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--fs-lg);
  font-weight: 700;
  color: #ffffff;
}

.welcome-footer-copy {
  font-size: var(--fs-sm);
  color: rgba(255, 255, 255, 0.7);
}

[data-theme='dark'] .welcome-footer-logo {
  color: var(--color-primary);
}

[data-theme='dark'] .welcome-footer-copy {
  color: var(--color-text-tertiary);
}

@media (max-width: 600px) {
  .welcome-footer-inner {
    flex-direction: column;
    text-align: center;
  }
}
</style>
