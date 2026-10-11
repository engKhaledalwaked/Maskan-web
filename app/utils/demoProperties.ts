import type { Property, PropertyCategory } from '~/types'
import { DEMO_OWNER_ID, cloneDemoPropertySeeds, isPublicDemoCatalogId } from '~~/shared/demoProperties'

export function isDemoProperty(property: Pick<Property, 'id' | 'name' | 'ownerId'> | null | undefined) {
  if (!property) return false
  return (
    property.id.startsWith('demo-') ||
    isPublicDemoCatalogId(property.id) ||
    property.ownerId === DEMO_OWNER_ID ||
    /(?:^|\s)(?:تجريبي(?:ة)?|demo)(?:\s|$)/i.test(property.name || '')
  )
}

export const defaultPropertyImages: Record<PropertyCategory, string> = {
  tourist: '/images/sections/tourist-apartments-rooms.webp',
  student: '/images/sections/student-housing.webp',
  residential: '/images/sections/residential-apartments.webp',
}

function toDemoProperty(seed: ReturnType<typeof cloneDemoPropertySeeds>[number]): Property {
  return {
    ...seed,
    ownerId: DEMO_OWNER_ID,
    boosted: seed.boostLevel !== null,
    saved: false,
  }
}

export const demoProperties: Property[] = cloneDemoPropertySeeds().map(toDemoProperty)

export function getDemoProperties(category?: PropertyCategory): Property[] {
  return cloneDemoPropertySeeds(category).map(toDemoProperty)
}

export function getDemoPropertyById(id: string): Property | null {
  const property = demoProperties.find((item) => item.id === id)
  if (!property) return null

  return {
    ...property,
    location: { ...property.location },
    images: [...property.images],
    rentalTypes: property.rentalTypes ? [...property.rentalTypes] : undefined,
    amenities: [...property.amenities],
  }
}
