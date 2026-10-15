/** The booking named in `?booking=` (notification links): highlighted and scrolled into view. */
export function useFocusedBooking() {
  const route = useRoute()
  const focusedId = computed(() => (typeof route.query.booking === 'string' ? route.query.booking : ''))

  async function scrollToFocused() {
    if (!focusedId.value) return
    await nextTick()
    document.getElementById(`booking-${focusedId.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return { focusedId, scrollToFocused }
}
