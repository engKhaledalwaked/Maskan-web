export const APP_NAME = 'مسكن'
export const APP_TAGLINE = 'منصة تأجير العقارات في الأردن'

export const ROUTES = {
  HOME: '/',
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  HOST_LOGIN: '/auth/host-login',
  HOST_REGISTER: '/auth/host-register',
  FAVORITES: '/favorites',
  ACCOUNT: '/account',
  PROPERTIES: '/properties',
} as const

export const PROPERTY_CATEGORIES = {
  TOURIST: 'tourist',
  STUDENT: 'student',
  RESIDENTIAL: 'residential',
} as const

export const PRICE_LABELS = {
  per_day: 'property.per_day',
  per_month: 'property.per_month',
} as const

export const CATEGORY_GRADIENTS = {
  tourist: 'linear-gradient(135deg, #0B2B56, #1a4a8a)',
  student: 'linear-gradient(135deg, #1a4a8a, #2d6bc4)',
  residential: 'linear-gradient(135deg, #FF6B35, #e55a28)',
} as const

export const STORAGE_KEYS = {
  THEME: 'maskan_theme',
  LANGUAGE: 'maskan_lang',
  AUTH_TOKEN: 'maskan_auth_token',
} as const

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    ME: '/api/users/me',
  },
  PROPERTIES: {
    LIST: '/api/properties',
    DETAIL: (id: string) => `/api/properties/${id}`,
  },
  FAVORITES: {
    LIST: '/api/favorites',
    ITEM: (id: string) => `/api/favorites/${id}`,
  },
} as const
