export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) return

  const { user, loadStoredSession } = useAuth()
  const localePath = useLocalePath()

  if (!user.value) {
    await loadStoredSession()
  }

  if (!user.value) {
    return navigateTo(localePath('/auth/login'))
  }

  if (user.value.role !== 'admin') {
    return navigateTo(localePath('/'))
  }
})
