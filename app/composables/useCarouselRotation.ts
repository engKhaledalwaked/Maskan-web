import type { Ref } from 'vue'

interface CarouselRotationOptions {
  /** Auto-rotation stays off while this is true (e.g. loading or error). */
  blocked: Ref<boolean>
  /** Focus inside elements matching this selector pauses rotation. */
  itemSelector: string
  pageSize?: number
  intervalMs?: number
}

/**
 * Paged, auto-rotating view over `items`. Rotation pauses on user request, while
 * an item has focus or a touch is active, when the tab is hidden, and when the
 * user prefers reduced motion.
 */
export function useCarouselRotation<T>(items: Ref<T[]>, options: CarouselRotationOptions) {
  const { blocked, itemSelector, pageSize = 3, intervalMs = 6000 } = options

  const pageIndex = ref(0)
  const pausedByUser = ref(false)
  const isFocusWithin = ref(false)
  const isPointerActive = ref(false)
  const transitionDirection = ref<-1 | 1>(1)
  const announcedPage = ref<number | null>(null)
  const pageIsVisible = ref(true)
  const prefersReducedMotion = ref(false)

  const pageCount = computed(() => Math.max(1, Math.ceil(items.value.length / pageSize)))
  const hasMultiplePages = computed(() => pageCount.value > 1)
  const visibleItems = computed(() => {
    const all = items.value
    const visibleCount = Math.min(pageSize, all.length)
    if (!visibleCount) return []

    const start = (pageIndex.value * pageSize) % all.length
    return Array.from({ length: visibleCount }, (_, offset) => all[(start + offset) % all.length]!)
  })
  const canAutoRotate = computed(
    () =>
      hasMultiplePages.value &&
      !pausedByUser.value &&
      !isFocusWithin.value &&
      !isPointerActive.value &&
      pageIsVisible.value &&
      !prefersReducedMotion.value &&
      !blocked.value,
  )

  let timer: ReturnType<typeof setInterval> | null = null
  let reducedMotionQuery: MediaQueryList | null = null

  function clearTimer() {
    if (!timer) return
    clearInterval(timer)
    timer = null
  }

  function startTimer() {
    clearTimer()
    if (!import.meta.client || !canAutoRotate.value) return
    timer = setInterval(() => {
      transitionDirection.value = 1
      pageIndex.value = (pageIndex.value + 1) % pageCount.value
    }, intervalMs)
  }

  function changePage(direction: -1 | 1) {
    transitionDirection.value = direction
    pageIndex.value = (pageIndex.value + direction + pageCount.value) % pageCount.value
    announcedPage.value = null
    nextTick(() => {
      announcedPage.value = pageIndex.value + 1
    })
    startTimer()
  }

  function togglePaused() {
    pausedByUser.value = !pausedByUser.value
  }

  function reset() {
    pageIndex.value = 0
    startTimer()
  }

  function isItemFocus(target: EventTarget | null) {
    return target instanceof HTMLElement && Boolean(target.closest(itemSelector))
  }

  function onFocusIn(event: FocusEvent) {
    isFocusWithin.value = isItemFocus(event.target)
  }

  function onFocusOut(event: FocusEvent) {
    isFocusWithin.value = isItemFocus(event.relatedTarget)
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'mouse') isPointerActive.value = true
  }

  function onPointerEnd(event: PointerEvent) {
    if (event.pointerType !== 'mouse') isPointerActive.value = false
  }

  function handleVisibilityChange() {
    pageIsVisible.value = document.visibilityState === 'visible'
  }

  function handleReducedMotionChange(event: MediaQueryListEvent) {
    prefersReducedMotion.value = event.matches
  }

  watch(canAutoRotate, startTimer, { immediate: true })
  watch(pageCount, (count) => {
    if (pageIndex.value >= count) pageIndex.value = 0
    startTimer()
  })

  onMounted(() => {
    pageIsVisible.value = document.visibilityState === 'visible'
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    prefersReducedMotion.value = reducedMotionQuery.matches
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)
    startTimer()
  })

  onBeforeUnmount(() => {
    clearTimer()
    reducedMotionQuery?.removeEventListener('change', handleReducedMotionChange)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return {
    pageIndex,
    pageCount,
    hasMultiplePages,
    visibleItems,
    pausedByUser,
    transitionDirection,
    announcedPage,
    prefersReducedMotion,
    changePage,
    togglePaused,
    reset,
    onFocusIn,
    onFocusOut,
    onPointerDown,
    onPointerEnd,
  }
}
