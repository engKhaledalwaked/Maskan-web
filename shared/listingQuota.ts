/** Monthly listing publish quota (calendar month, Asia/Amman). */
export interface ListingQuota {
  /** -1 = unlimited */
  limit: number
  used: number
  /** -1 = unlimited */
  remaining: number
  resetsAt: string | null
}
