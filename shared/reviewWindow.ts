// Review eligibility window — single source of truth for client and server.
//
// A booking can be reviewed from the start of the stay until one week after it
// ends. We add 8 days to end_date (not 7) so the entire 7th day after the stay
// remains open rather than cutting off at that day's 00:00 UTC.

export interface ReviewableBooking {
  start_date?: string | null
  end_date?: string | null
}

const WINDOW_AFTER_END_MS = 8 * 24 * 60 * 60 * 1000

export function reviewWindowBounds(booking: ReviewableBooking) {
  const startMs = booking.start_date ? Date.parse(`${booking.start_date}T00:00:00Z`) : Number.NaN
  const endMs = booking.end_date ? Date.parse(`${booking.end_date}T00:00:00Z`) : Number.NaN
  const closesAtMs = Number.isFinite(endMs) ? endMs + WINDOW_AFTER_END_MS : Number.NaN
  return { startMs, closesAtMs }
}

export function isWithinReviewWindow(
  booking: ReviewableBooking,
  nowMs: number = Date.now(),
): boolean {
  const { startMs, closesAtMs } = reviewWindowBounds(booking)
  const afterStart = !Number.isFinite(startMs) || nowMs >= startMs
  const beforeClose = !Number.isFinite(closesAtMs) || nowMs <= closesAtMs
  return afterStart && beforeClose
}
