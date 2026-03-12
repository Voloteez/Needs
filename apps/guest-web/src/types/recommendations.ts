export type RecommendationCategory =
  | 'restaurant'
  | 'cafe'
  | 'grocery'
  | 'attraction'
  | 'transport'
  | 'pharmacy'
  | 'entertainment'
  | 'studio'

export type PriceLevel = 1 | 2 | 3 | 4

export interface Coordinates {
  lat: number
  lng: number
}

export interface Recommendation {
  id: string
  category: RecommendationCategory
  name: string
  description: string
  address: string
  coordinates: Coordinates
  distance: string // e.g. "5 min walk"
  distanceMeters: number
  rating: number
  reviewCount: number
  priceLevel?: PriceLevel
  photoUrl?: string
  hours?: string
  phone?: string
  website?: string
  tags: string[]
  hostNote?: string // Personal note from host
  isFeatured?: boolean
}

export interface RecommendationsData {
  propertyName: string
  propertyCity: string
  propertyCoordinates: Coordinates
  categories: {
    category: RecommendationCategory
    label: string
    icon: string
    recommendations: Recommendation[]
  }[]
}

export const categoryLabels: Record<RecommendationCategory, string> = {
  restaurant: 'Restaurants',
  cafe: 'Cafés & Bakeries',
  grocery: 'Grocery & Shopping',
  attraction: 'Things to Do',
  transport: 'Getting Around',
  pharmacy: 'Essentials',
  entertainment: 'Entertainment',
  studio: 'Studios & Fitness',
}

// Category icons are now rendered as SVGs via @/utils/icons.tsx
// categoryIconName(category) → SvgIcon / svgIconHtml
