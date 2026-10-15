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

// The refresh timer and in-flight promise are shared only by browser callers.
// Server-rendered requests must keep their refresh work isolated per request so
// one visitor's session can never be reused by another visitor.
let refreshTimer: ReturnType<typeof setTimeout> | null = null
let refreshPromise: Promise<boolean> | null = null

function isSafeInternalPath(value: string) {
  return value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
}

function isOwnerPath(value: string) {
  const pathname = (value.split(/[?#]/, 1)[0] || '').replace(/^\/(ar|en)(?=\/|$)/, '')
  return pathname === '/owner' || pathname.startsWith('/owner/')
}

function decodeTokenExp(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = typeof atob === 'function' ? atob(normalized) : Buffer.from(normalized, 'base64').toString('binary')
    const json = JSON.parse(decoded)
    return typeof json.exp === 'number' ? json.exp : null
  } catch {
    return null
  }
}

export function useAuth() {
  const router = useRouter()
  const localePath = useLocalePath()

  // Keep the browser cookie longer than Supabase's session controls so token
  // refresh, inactivity timeout, and explicit logout decide when auth ends.
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 year
  const cookieOptions = {
    maxAge: COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'lax' as const,
    secure: !import.meta.dev,
  }

  const accessTokenCookie = useCookie<string | null>('maskan_access_token', cookieOptions)
  const refreshTokenCookie = useCookie<string | null>('maskan_refresh_token', cookieOptions)

  const user = useState<User | null>('auth_user', () => null)
  const accessToken = useState<string | null>('auth_access_token', () => accessTokenCookie.value || null)
  const isAuthenticated = computed(() => !!user.value)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  function readStoredToken() {
    return accessTokenCookie.value || null
  }

  function persistSession(session?: AuthPayload['session']) {
    const token = session?.access_token || null
    accessToken.value = token
    accessTokenCookie.value = token

    if (token) {
      if (session?.refresh_token) {
        refreshTokenCookie.value = session.refresh_token
      }
      scheduleTokenRefresh()
      return
    }

    refreshTokenCookie.value = null
    scheduleTokenRefresh()
  }

  // Refreshes the access token using the stored refresh token. The session is
  // cleared only when Supabase rejects the refresh token (revoked or signed out);
  // network errors and outages keep the user signed in so they can retry.
  async function refreshSession(): Promise<boolean> {
    const refreshToken = refreshTokenCookie.value
    if (!refreshToken) {
      persistSession(null)
      user.value = null
      return false
    }

    const performRefresh = async (): Promise<boolean> => {
      let response: ApiResponse<AuthPayload>
      try {
        response = await $fetch<ApiResponse<AuthPayload>>('/api/auth/refresh', {
          method: 'POST',
          // The access token lets the server renew a showcase session that was revoked elsewhere.
          body: { refresh_token: refreshToken, access_token: accessTokenCookie.value },
        })
      } catch {
        return false
      }

      if (response.success && response.data?.session?.access_token) {
        persistSession(response.data.session)
        return true
      }

      // Another tab (or the server render) rotated the session meanwhile: adopt it.
      if (refreshTokenCookie.value && refreshTokenCookie.value !== refreshToken && accessTokenCookie.value) {
        accessToken.value = accessTokenCookie.value
        scheduleTokenRefresh()
        return true
      }

      if (response.error?.code === 'SESSION_EXPIRED') {
        persistSession(null)
        user.value = null
      }
      return false
    }

    // The browser can coalesce simultaneous refreshes. Do not use this module
    // state during SSR: it is shared by concurrent requests on the server.
    if (!import.meta.client) return performRefresh()

    if (refreshPromise) return refreshPromise
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
    return refreshPromise
  }

  // Returns a usable access token, refreshing first if it is expired or within
  // 60s of expiring. This also runs during SSR so direct protected-route visits
  // can recover from an expired access token using the request's refresh cookie.
  async function ensureValidToken(): Promise<string | null> {
    const token = accessToken.value || readStoredToken()
    if (!token) return null

    const exp = decodeTokenExp(token)
    if (exp === null) return token

    const now = Math.floor(Date.now() / 1000)
    if (exp - now > 60) return token

    // On a temporary failure keep the current token; the next call retries the refresh.
    await refreshSession()
    return accessToken.value
  }

  // Schedules a background refresh ~60s before the current token expires. Note
  // that browsers throttle timers in background tabs, so this is backed up by a
  // visibility/focus refresh in the session-refresh plugin.
  function scheduleTokenRefresh() {
    if (!import.meta.client) return

    if (refreshTimer) {
      clearTimeout(refreshTimer)
      refreshTimer = null
    }

    const token = accessToken.value
    if (!token) return

    const exp = decodeTokenExp(token)
    if (exp === null) return

    const now = Math.floor(Date.now() / 1000)
    const delaySeconds = Math.max(exp - now - 60, 5)
    refreshTimer = setTimeout(() => {
      // refreshSession() persists the new session, which reschedules the timer.
      refreshSession()
    }, delaySeconds * 1000)
  }

  async function getAuthHeaders() {
    const token = await ensureValidToken()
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
        const redirect = resolvePostAuthPath()
        await router.push({
          path: localePath('/auth/login'),
          query: { redirect },
        })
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
        headers: await getAuthHeaders(),
      })
      persistSession(null)
      user.value = null
      await router.push(localePath('/'))
    } finally {
      isLoading.value = false
    }
  }

  async function fetchProfile() {
    const headers = await getAuthHeaders()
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

  async function updateProfile(
    payload: Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'avatar'>> & {
      preferredLanguage?: 'ar' | 'en'
      preferredTheme?: 'light' | 'dark'
    },
  ) {
    isLoading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/users/me', {
        method: 'PATCH',
        headers: await getAuthHeaders(),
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

    // Refresh up front so a tab reopened after the token expired recovers
    // instead of firing requests with a dead token.
    await ensureValidToken()

    if (!accessToken.value) {
      user.value = null
      return null
    }

    scheduleTokenRefresh()

    if (user.value) return user.value
    return await fetchProfile()
  }

  type OtpChannel = 'phone' | 'email'
  type OtpPurpose = 'registration' | 'password_change' | 'password_reset' | 'phone_change' | 'email_change'

  async function requestOtp(identifier: string, channel: OtpChannel, purpose: OtpPurpose) {
    try {
      const response = await $fetch<ApiResponse<{ expiresAt: string; target: string }>>('/api/auth/otp/send', {
        method: 'POST',
        body: { identifier, channel, purpose },
        headers: await getAuthHeaders(),
      })
      if (!response.success) {
        return { success: false, error: response.error?.message || 'تعذّر إرسال رمز التحقق' }
      }
      return { success: true, ...response.data }
    } catch {
      return { success: false, error: 'تعذّر إرسال رمز التحقق' }
    }
  }

  async function changePasswordWithOtp(payload: { currentPassword: string; newPassword: string; code: string }) {
    isLoading.value = true
    error.value = null
    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/auth/change-password', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: payload,
      })
      if (!response.success) {
        error.value = response.error?.message || 'تعذّر تغيير كلمة المرور'
        return { success: false, error: error.value }
      }
      return { success: true }
    } catch {
      error.value = 'تعذّر تغيير كلمة المرور'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  async function resetPasswordWithOtp(payload: {
    identifier: string
    channel: OtpChannel
    newPassword: string
    code: string
  }) {
    isLoading.value = true
    error.value = null
    try {
      const response = await $fetch<ApiResponse<{ updated: boolean }>>('/api/auth/reset-password', {
        method: 'POST',
        body: payload,
      })
      if (!response.success) {
        error.value = response.error?.message || 'تعذّر إعادة تعيين كلمة المرور'
        return { success: false, error: error.value }
      }
      return { success: true }
    } catch (resetError: any) {
      error.value = resetError?.data?.error?.message || 'تعذّر إعادة تعيين كلمة المرور'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  async function changePhoneWithOtp(payload: { newPhone: string; code: string }) {
    isLoading.value = true
    error.value = null
    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/auth/change-phone', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: payload,
      })
      if (!response.success || !response.data?.user) {
        error.value = response.error?.message || 'تعذّر تغيير رقم الهاتف'
        return { success: false, error: error.value }
      }
      user.value = response.data.user
      return { success: true, user: user.value }
    } catch {
      error.value = 'تعذّر تغيير رقم الهاتف'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  async function changeEmailWithOtp(payload: { newEmail: string; code: string }) {
    isLoading.value = true
    error.value = null
    try {
      const response = await $fetch<ApiResponse<{ user: User }>>('/api/auth/change-email', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: payload,
      })
      if (!response.success || !response.data?.user) {
        error.value = response.error?.message || 'تعذّر تغيير البريد الإلكتروني'
        return { success: false, error: error.value }
      }
      user.value = response.data.user
      return { success: true, user: user.value }
    } catch {
      error.value = 'تعذّر تغيير البريد الإلكتروني'
      return { success: false, error: error.value }
    } finally {
      isLoading.value = false
    }
  }

  function resolvePostAuthPath() {
    // Reading the router's current route lazily avoids calling `useRoute()` from
    // route middleware, while still preserving deep links through auth flows.
    const currentRoute = router.currentRoute.value
    const redirect = currentRoute.query.redirect || currentRoute.query.returnTo
    const value = Array.isArray(redirect) ? redirect[0] : redirect

    if (typeof value === 'string' && isSafeInternalPath(value)) {
      // A host may only be returned to its own protected area. This preserves a
      // requested /owner/* deep link without letting a query parameter steer a
      // host session into an unrelated flow.
      const mayUseRedirect = user.value?.role === 'host' ? isOwnerPath(value) : !isOwnerPath(value)
      if (mayUseRedirect) {
        return value
      }
    }

    return localePath(user.value?.role === 'host' ? '/owner' : '/home')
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
    ensureValidToken,
    refreshSession,
    scheduleTokenRefresh,
    requestOtp,
    changePasswordWithOtp,
    resetPasswordWithOtp,
    changePhoneWithOtp,
    changeEmailWithOtp,
  }
}
