import { describe, expect, it } from 'vitest'
import {
  addDaysToDateOnly,
  ammanTodayIso,
  billingPeriodCount,
  dateOnlyToDayIndex,
  estimatedBookingTotal,
  minimumEndDate,
  stayLengthInDays,
} from '../../shared/bookingDates'

describe('booking date helpers', () => {
  it('uses the calendar date in Amman instead of UTC', () => {
    expect(ammanTodayIso(new Date('2026-01-01T21:30:00.000Z'))).toBe('2026-01-02')
  })

  it('rejects invalid calendar dates', () => {
    expect(dateOnlyToDayIndex('2026-02-31')).toBeNull()
    expect(dateOnlyToDayIndex('19/07/2026')).toBeNull()
  })

  it('adds days without timezone or daylight-saving drift', () => {
    expect(addDaysToDateOnly('2026-02-28', 1)).toBe('2026-03-01')
    expect(minimumEndDate('2026-07-19', 'weekly')).toBe('2026-07-26')
    expect(minimumEndDate('2026-07-19', 'monthly')).toBe('2026-08-18')
    expect(minimumEndDate('2026-07-19', 'yearly')).toBe('2027-07-19')
  })

  it('calculates days and rounds partial rental periods up', () => {
    expect(stayLengthInDays('2026-07-19', '2026-08-03')).toBe(15)
    expect(billingPeriodCount('weekly', '2026-07-19', '2026-08-03')).toBe(3)
    expect(estimatedBookingTotal(100, 'weekly', '2026-07-19', '2026-08-03')).toBe(300)
  })
})
