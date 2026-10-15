/**
 * Shared state for the rental confirmation dialog, so it can be opened from the
 * notification bell, the notifications page or the account page.
 */
export function useRentalConfirmation() {
  const activeRentalId = useState<string | null>('rental-confirmation-id', () => null)
  // Bumped after the tenant answers so rental lists can reload.
  const rentalsVersion = useState<number>('rental-confirmation-version', () => 0)

  function openRentalConfirmation(id: string) {
    activeRentalId.value = id
  }

  function closeRentalConfirmation() {
    activeRentalId.value = null
  }

  function markRentalsChanged() {
    rentalsVersion.value += 1
  }

  return { activeRentalId, rentalsVersion, openRentalConfirmation, closeRentalConfirmation, markRentalsChanged }
}
