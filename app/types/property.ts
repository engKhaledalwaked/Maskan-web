export interface Property {
  id: string
  unitId?: string
  name: string
  description?: string
  location: {
    city: string
    district?: string
    address?: string
  }
  price: number
  priceLabel: 'per_day' | 'per_week' | 'per_month' | 'per_year'
  category: PropertyCategory
  images: string[]
  contactPhone?: string
  rentalTypes?: RentalType[]
  availability?: PropertyAvailability
  bedrooms?: number
  bathrooms?: number
  area?: number
  amenities: string[]
  ownerId: string
  boosted: boolean
  boostLevel?: BoostLevel | null
  saved: boolean
  rating?: number
  reviewCount?: number
  createdAt: string
  updatedAt: string
}

export type BoostLevel = 'basic' | 'pro'

export type PropertyCategory = 'tourist' | 'student' | 'residential'
export type RentalType = 'daily' | 'weekly' | 'monthly' | 'yearly'
export type PropertyAvailability = 'available' | 'occupied' | 'maintenance' | 'locked' | 'unknown'

export interface PropertyFilters {
  category?: PropertyCategory
  city?: string
  rentalType?: RentalType
  minPrice?: number
  maxPrice?: number
  bedrooms?: number
  amenities?: string[]
}

export interface PropertyCardProps {
  property: Property
  variant?: 'default' | 'compact' | 'featured'
}
