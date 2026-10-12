import type { BookingRentalType } from '~~/shared/bookingDates'

export interface BookingDraft {
  version: 1
  propertyId: string
  unitId: string
  rentalType: BookingRentalType
  startDate: string
  endDate: string
  returnTo: string
  updatedAt: number
}

const DRAFT_KEY = 'maskan_booking_draft'
const DRAFT_MAX_AGE = 7 * 24 * 60 * 60 * 1000

type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function saveBookingDraft(draft: BookingDraft, storage: DraftStorage = localStorage) {
  storage.setItem(DRAFT_KEY, JSON.stringify(draft))
}

/** Returns the stored draft for this property, or null. Expired or corrupt drafts are removed. */
export function loadBookingDraft(
  propertyId: string,
  storage: DraftStorage = localStorage,
  now = Date.now(),
): BookingDraft | null {
  try {
    const raw = storage.getItem(DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw) as BookingDraft
    const isExpired = !draft.updatedAt || now - draft.updatedAt > DRAFT_MAX_AGE
    if (isExpired) storage.removeItem(DRAFT_KEY)
    if (draft.version !== 1 || draft.propertyId !== propertyId || isExpired) return null
    return draft
  } catch {
    storage.removeItem(DRAFT_KEY)
    return null
  }
}

export function clearBookingDraft(storage: DraftStorage = localStorage) {
  storage.removeItem(DRAFT_KEY)
}
