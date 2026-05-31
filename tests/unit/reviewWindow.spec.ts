import { describe, it, expect } from 'vitest'
import { isWithinReviewWindow, reviewWindowBounds } from '../../shared/reviewWindow'

// Stay: 10 Jan 2026 → 20 Jan 2026. The window stays open through 27 Jan
// (one full week after the end), closing at 28 Jan 00:00 UTC.
const booking = { start_date: '2026-01-10', end_date: '2026-01-20' }
const at = (iso: string) => Date.parse(iso)

describe('isWithinReviewWindow', () => {
  it('rejects before the stay starts', () => {
    expect(isWithinReviewWindow(booking, at('2026-01-09T12:00:00Z'))).toBe(false)
  })

  it('allows on the first day of the stay', () => {
    expect(isWithinReviewWindow(booking, at('2026-01-10T00:00:00Z'))).toBe(true)
  })

  it('allows during the stay', () => {
    expect(isWithinReviewWindow(booking, at('2026-01-15T12:00:00Z'))).toBe(true)
  })

  it('allows throughout the 7th day after the stay ends', () => {
    expect(isWithinReviewWindow(booking, at('2026-01-27T23:59:00Z'))).toBe(true)
  })

  it('rejects once the week-after window has passed', () => {
    expect(isWithinReviewWindow(booking, at('2026-01-29T00:00:00Z'))).toBe(false)
  })

  it('is permissive when booking dates are missing', () => {
    expect(isWithinReviewWindow({}, Date.now())).toBe(true)
  })
})

describe('reviewWindowBounds', () => {
  it('closes 8 days after end_date (00:00 of the 8th day)', () => {
    const { startMs, closesAtMs } = reviewWindowBounds(booking)
    expect(startMs).toBe(at('2026-01-10T00:00:00Z'))
    expect(closesAtMs).toBe(at('2026-01-28T00:00:00Z'))
  })

  it('returns NaN bounds for missing dates', () => {
    const { startMs, closesAtMs } = reviewWindowBounds({})
    expect(Number.isNaN(startMs)).toBe(true)
    expect(Number.isNaN(closesAtMs)).toBe(true)
  })
})
