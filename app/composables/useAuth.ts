import type { ApiResponse, User, LoginCredentials, RegisterData } from '~/types'

interface AuthPayload {
  session?: {
    access_token?: string
    refresh_token?: string
  } | null
  user?: unknown
}

interface LoginOptions {
  endpoint?: string
  redirectTo?: string
}

export function useAuth() {
  const router = useRouter()
  const route = useRoute()
  const localePath = useLocalePath()

  const user = useState<User | null>('auth_user', () => null)
  const accessToken = useState<string | null>('auth_access_token', () => null)
  const isAuthenticated = computed(() => !!user.value)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  function readStoredToken() {
    if (!import.meta.client) return null
    return localStorage.getItem('maskan_access_token')
  }

  function persistSession(session?: AuthPayload['session']) {
    const token = session?.access_token || null
    accessToken.value = token

    if (!import.meta.client) return

    if (token) {
      localStorage.setItem('maskan_access_token', token)
      if (session?.refresh_token) {
        localStorage.setItem('maskan_refresh_token', session.refresh_token)
      }
      return
    }

    localStorage.removeItem('maskan_access_token')
    localStorage.removeItem('maskan_refresh_token')
  }

  function getAuthHeaders() {
    const token = accessToken.value || readStoredToken()
    return token ? { Authorization: `Bearer ${token}` } : undefined
  }

  async function login(credentials: LoginCredentials, options: LoginOptions = {}) {
    isLoading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<AuthPayload>>(options.endpoint || '/api/auth/login', {
        method: 'POST',
        body: credentials,
      })

      if (!response.success) {
        error.value = response.error?.message || 'تعذر تسجيل الدخول'
        return { success: false, error: error.value }
      }

      persistSession(response.data?.session)
      if (!response.data?.session?.access_token) {
        error.value = 'لم يتم إنشاء جلسة دخول. حاول مرة أخرى.'
        return { success: false, error: error.value }
      }
      await fetchProfile()
      await router.push(options.redirectTo || resolvePostAuthPath())
      return { success: true, user: user.value || response.data?.user }
    } catch (e) {
      error.value = 'حدث خطأ غير متوقع'
      return { success: false, error: 'حدث خطأ غير متوقع' }
    } finally {
      isLoading.value = false
    }
  }

  async function register(data: RegisterData) {
    isLoading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<AuthPayload>>('/api/auth/register', {
        method: 'POST',
        body: data,
      })

      if (!response.success) {
        error.value = response.error?.message || 'تعذر إنشاء الحساب'
        return { success: false, error: error.value }
      }

      persistSession(response.data?.session)
      if (response.data?.session?.access_token) {
        await fetchProfile()
        await router.push(resolvePostAuthPath())
      } else {
        await router.push(localePath('/auth/login'))
      }
      return { success: true, user: user.value || response.data?.user }
    } catch (e) {
      error.value = 'حدث خطأ غير متوقع'
      return { success: false, error: 'حدث خطأ غير متوقع' }
    } finally {
      isLoading.value = false
    }
  }

  async function logout() {
    isLoading.value = true

    try {
      await $fetch('/api/auth/logout', {
        method: 'POST',
        headers: getAuthHeaders(),
      })
      persistSession(null)
      user.value = null
      await router.push(localePath('/'))
    } finally {
      isLoading.value = false
    }
  }

  async function fetchProfile() {
    const headers = getAuthHeaders()
    if (!headers) {
      user.value = null
      return null
    }

    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/users/me', { headers })
      user.value = response.success ? response.data?.user || null : null
      return user.value
    } catch (profileError) {
      user.value = null
      return null
    }
  }

  async function updateProfile(payload: Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'avatar'>> & {
    preferredLanguage?: 'ar' | 'en'
    preferredTheme?: 'light' | 'dark'
  }) {
    isLoading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/users/me', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: payload,
      })

      if (!response.success || !response.data?.user) {
        error.value = response.error?.message || 'تعذر تحديث الحساب'
        return { success: false, error: error.value }
      }

      user.value = response.data.user
      return { success: true, user: user.value }
    } catch (profileError) {
      error.value = 'تعذر تحديث الحساب'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  async function loadStoredSession() {
    if (!accessToken.value) {
      accessToken.value = readStoredToken()
    }

    if (!accessToken.value) {
      user.value = null
      return null
    }

    if (user.value) return user.value
    return await fetchProfile()
  }

  function resolvePostAuthPath() {
    const redirect = route.query.redirect || route.query.returnTo
    const value = Array.isArray(redirect) ? redirect[0] : redirect

    if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
      return value
    }

    return localePath('/home')
  }

  return {
    user,
    accessToken,
    isAuthenticated,
    isLoading,
    error,
    login,
    register,
    logout,
    fetchProfile,
    updateProfile,
    loadStoredSession,
    getAuthHeaders,
  }
}
