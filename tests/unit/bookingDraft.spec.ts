import { describe, it, expect } from 'vitest'
import { clearBookingDraft, loadBookingDraft, saveBookingDraft, type BookingDraft } from '../../app/utils/bookingDraft'

function memoryStorage() {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

const now = Date.parse('2026-10-12T10:00:00Z')
const day = 24 * 60 * 60 * 1000
const draft: BookingDraft = {
  version: 1,
  propertyId: 'property-1',
  unitId: 'unit-1',
  rentalType: 'monthly',
  startDate: '2026-11-01',
  endDate: '2026-12-01',
  returnTo: '/property/property-1',
  updatedAt: now - day,
}

describe('booking draft storage', () => {
  it('round-trips a draft for the same property', () => {
    const storage = memoryStorage()
    saveBookingDraft(draft, storage)
    expect(loadBookingDraft('property-1', storage, now)).toEqual(draft)
  })

  it('ignores a draft for another property and keeps it stored', () => {
    const storage = memoryStorage()
    saveBookingDraft(draft, storage)
    expect(loadBookingDraft('property-2', storage, now)).toBeNull()
    expect(storage.items.size).toBe(1)
  })

  it('removes a draft older than seven days', () => {
    const storage = memoryStorage()
    saveBookingDraft({ ...draft, updatedAt: now - 8 * day }, storage)
    expect(loadBookingDraft('property-1', storage, now)).toBeNull()
    expect(storage.items.size).toBe(0)
  })

  it('ignores an unknown draft version', () => {
    const storage = memoryStorage()
    saveBookingDraft({ ...draft, version: 2 as 1 }, storage)
    expect(loadBookingDraft('property-1', storage, now)).toBeNull()
  })

  it('removes corrupt JSON', () => {
    const storage = memoryStorage()
    storage.setItem('maskan_booking_draft', '{not json')
    expect(loadBookingDraft('property-1', storage, now)).toBeNull()
    expect(storage.items.size).toBe(0)
  })

  it('clears the stored draft', () => {
    const storage = memoryStorage()
    saveBookingDraft(draft, storage)
    clearBookingDraft(storage)
    expect(storage.items.size).toBe(0)
  })
})
