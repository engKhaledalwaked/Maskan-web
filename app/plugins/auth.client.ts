// Restore the user's session from the auth cookie so auth-aware UI (e.g. the
// navbar) reflects the real state on every page.
//
// This MUST run after hydration: the server renders logged-out (it has no
// session), so if we populated `user` before the first client render, the
// navbar would hydrate logged-in over a logged-out SSR tree and Vue would
// report "Hydration completed but contains mismatches". Running on
// `app:mounted` keeps the first client render identical to the server, then
// updates reactively once the session loads.
export default defineNuxtPlugin((nuxtApp) => {
  const { loadStoredSession } = useAuth()
  nuxtApp.hook('app:mounted', () => {
    loadStoredSession()
  })
})
