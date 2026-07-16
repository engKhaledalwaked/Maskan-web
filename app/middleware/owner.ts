export default defineNuxtRouteMiddleware(async (to) => {
  const { user, isAuthenticated, loadStoredSession } = useAuth()
  const localePath = useLocalePath()

  // This middleware runs during SSR as well as client-side navigation. Restoring
  // the profile in both places prevents a valid owner session from being treated
  // as logged out when a deep link is refreshed or opened in a new tab.
  if (!isAuthenticated.value) {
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
