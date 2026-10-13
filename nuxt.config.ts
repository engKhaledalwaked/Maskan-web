import { SUPABASE_PROJECT } from './server/config/supabase'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/i18n',
    '@pinia/nuxt',
  ],

  components: [
    { path: '~/components', pathPrefix: false },
  ],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      title: 'مسكن - Maskan | منصة تأجير العقارات في الأردن',
      htmlAttrs: {
        dir: 'rtl',
        lang: 'ar',
      },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'مسكن - منصة تأجير الشقق والعقارات في الأردن. ابحث عن شقق سكنية، سياحية، وطلابية بسهولة.' },
        { property: 'og:site_name', content: 'Maskan' },
        { property: 'og:type', content: 'website' },
        { property: 'og:image', content: '/images/hero.png' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700;800&display=swap'
        },
        { rel: 'icon', type: 'image/png', href: '/maskan-logo.png' },
        { rel: 'apple-touch-icon', href: '/maskan-logo.png' },
      ],
    },
  },

  i18n: {
    restructureDir: '.',
    langDir: 'app/locales',
    locales: [
      { code: 'ar', name: 'العربية', dir: 'rtl', file: 'ar.json' },
      { code: 'en', name: 'English', dir: 'ltr', file: 'en.json' },
    ],
    defaultLocale: 'ar',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'maskan_lang',
    },
  },

  runtimeConfig: {
    supabaseUrl: process.env.SUPABASE_URL || SUPABASE_PROJECT.url,
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || SUPABASE_PROJECT.publishableKey,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || SUPABASE_PROJECT.anonPublicKey,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    myfatoorahApiKey: process.env.MYFATOORAH_API_KEY || '',
    myfatoorahBaseUrl: process.env.MYFATOORAH_BASE_URL || 'https://apitest.myfatoorah.com',
    // When CLIQ_ALIAS is set, owner payments are collected by manual CliQ transfer
    // (confirmed from the dashboard) instead of the MyFatoorah card gateway.
    cliqAlias: process.env.CLIQ_ALIAS || '',
    cliqAccountName: process.env.CLIQ_ACCOUNT_NAME || '',
    public: {
      supabaseUrl: process.env.SUPABASE_URL || SUPABASE_PROJECT.url,
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || SUPABASE_PROJECT.anonPublicKey,
      siteUrl: process.env.PUBLIC_SITE_URL || 'http://localhost:3000',
    },
  },

  routeRules: {
    '/api/**': { cors: true },
  },

  nitro: {
    // Let Vercel receive a native Nitro output while keeping local/server builds unchanged.
    preset: process.env.VERCEL ? 'vercel' : 'node-server',
  },

  typescript: {
    strict: true,
    // vue-tsc currently mis-resolves this Windows workspace path because it
    // contains a space ("Maskan v2"). Keep strict IDE types, but let Nuxt build.
    typeCheck: false,
  },

  experimental: {
    payloadExtraction: true,
  },
})
