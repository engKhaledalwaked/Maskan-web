export default defineNuxtRouteMiddleware(async (to) => {
  const { user, isAuthenticated, loadStoredSession } = useAuth()
  const localePath = useLocalePath()
  const normalizedPath = to.path.replace(/^\/(ar|en)(?=\/)/, '')

  const publicRoutes = [
    '/',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/auth/host-login',
    '/auth/host-register',
  ]

  const isPublicRoute = publicRoutes.some(
    (route) =>
      normalizedPath === route || normalizedPath.startsWith('/properties/') || normalizedPath.startsWith('/property/'),
  )

  if (!isAuthenticated.value) {
    await loadStoredSession()
  }

  if (!isAuthenticated.value && !isPublicRoute) {
    return navigateTo({
      path: localePath('/auth/login'),
      query: { redirect: to.fullPath },
    })
  }

  if (isAuthenticated.value && user.value?.role === 'host' && !normalizedPath.startsWith('/owner')) {
    return navigateTo(localePath('/owner'))
  }

  if (isAuthenticated.value && normalizedPath.startsWith('/auth/') && !normalizedPath.includes('host')) {
    return navigateTo(localePath('/home'))
  }
})
