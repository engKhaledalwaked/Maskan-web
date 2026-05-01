export default defineNuxtRouteMiddleware(async (to) => {
  const { user, isAuthenticated, loadStoredSession } = useAuth()
  const localePath = useLocalePath()

  if (import.meta.client && !isAuthenticated.value) {
    await loadStoredSession()
  }

  if (!isAuthenticated.value) {
    return navigateTo({
      path: localePath('/auth/host-login'),
      query: { redirect: to.fullPath },
    })
  }

  if (user.value?.role !== 'host') {
    return navigateTo(localePath('/home'))
  }
})
