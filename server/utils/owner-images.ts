const genericSectionImages = new Set([
  '/images/sections/tourist-apartments-rooms.webp',
  '/images/sections/student-housing.webp',
  '/images/sections/residential-apartments.webp',
])

const fallbackImages: Record<string, string[]> = {
  tourist: [
    '/images/properties/tourist-hotel-downtown.png',
    '/images/properties/tourist-chalet-aqaba.png',
  ],
  student: [
    '/images/properties/student-studio-jubeiha.png',
    '/images/properties/student-housing-irbid.png',
  ],
  residential: [
    '/images/properties/residential-abdoun.png',
    '/images/properties/residential-house-irbid.png',
    '/images/properties/palm-tower-irbid.png',
  ],
}

/**
 * Keep owner-uploaded photos intact while replacing only branded generic
 * placeholder images with clean property photos for dashboard surfaces.
 */
export function resolveOwnerImage(image: unknown, category?: string | null, id = '') {
  const candidate = typeof image === 'string' ? image.trim() : ''
  if (candidate && !genericSectionImages.has(candidate)) return candidate

  const choices = fallbackImages[category || ''] || fallbackImages.residential
  const index = [...id].reduce((total, character) => total + character.charCodeAt(0), 0) % choices.length
  return choices[index]!
}
