// Browsers throttle (or pause) timers in background tabs, so the scheduled
// token refresh in useAuth may not fire on time while the tab is inactive. When
// the user returns to the tab we proactively validate the token — refreshing it
// if it has expired or is about to — before any data fetch runs with a dead
// token (the cause of the "فشل في جلب العقارات" error after a long idle).
export default defineNuxtPlugin(() => {
  const { ensureValidToken } = useAuth()

  function revalidate() {
    if (document.visibilityState === 'visible') {
      ensureValidToken()
    }
  }

  document.addEventListener('visibilitychange', revalidate)
  window.addEventListener('focus', revalidate)
})
