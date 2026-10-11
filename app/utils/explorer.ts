import type { PropertyCategory, RentalType } from '~/types'
import type { PropertySort } from '~/composables/useProperties'

export type ExplorerCategory = PropertyCategory | 'all'

export interface ExplorerState {
  category: ExplorerCategory
  search: string
  city: string
  rentalType: RentalType | ''
  minPrice: string
  maxPrice: string
  bedrooms: string
  amenities: string[]
  sort: PropertySort
  page: number
}

export const explorerCategoryOptions: Array<{ value: ExplorerCategory; label: string; icon: string }> = [
  { value: 'all', label: 'explore.all_categories', icon: 'search' },
  { value: 'tourist', label: 'categories.tourist', icon: 'bed' },
  { value: 'student', label: 'categories.student', icon: 'student' },
  { value: 'residential', label: 'categories.residential', icon: 'building' },
]

export function rentalTypesForCategory(category: ExplorerCategory): RentalType[] {
  if (category === 'tourist') return ['daily', 'weekly']
  if (category === 'student') return ['weekly', 'monthly', 'yearly']
  if (category === 'residential') return ['monthly', 'yearly']
  return ['daily', 'weekly', 'monthly', 'yearly']
}

export function amenitiesForCategory(category: ExplorerCategory): string[] {
  if (category === 'tourist') return ['wifi', 'ac', 'parking']
  if (category === 'student') return ['wifi', 'furnished', 'study_desk', 'parking']
  if (category === 'residential') return ['parking', 'elevator', 'ac']
  return ['wifi', 'parking', 'ac', 'elevator', 'furnished']
}

export function cloneExplorerState(source: ExplorerState): ExplorerState {
  return { ...source, amenities: [...source.amenities] }
}
