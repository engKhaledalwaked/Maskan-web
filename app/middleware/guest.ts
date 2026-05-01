export default defineNuxtRouteMiddleware(async () => {
  const { user, isAuthenticated, loadStoredSession } = useAuth()
  const localePath = useLocalePath()

  if (import.meta.client && !isAuthenticated.value) {
    await loadStoredSession()
  }

  if (isAuthenticated.value) {
    return navigateTo(user.value?.role === 'host' ? localePath('/owner') : localePath('/home'))
  }
})
