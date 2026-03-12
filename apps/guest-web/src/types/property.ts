export type PropertyStatus = 'not_activated' | 'activated'

export type AITone = 'friendly' | 'professional' | 'casual'

export interface Property {
  id: string
  hostId: string
  hospitablePropertyId: string
  name: string
  displayName?: string
  description?: string
  propertyType?: string

  // Location
  addressStreet?: string
  addressCity?: string
  addressState?: string
  addressCountry: string
  addressPostalCode?: string
  latitude?: number
  longitude?: number

  // Details
  bedrooms?: number
  bathrooms?: number
  maxGuests?: number
  amenities: string[]
  houseRules?: string

  // Images
  photoUrl?: string
  photos: string[]

  // Check-in/out
  checkInTime?: string
  checkOutTime?: string
  checkInInstructions?: string
  checkOutInstructions?: string

  // Guest Access
  guestLinkCode?: string
  qrCodeUrl?: string

  // NEEDS Status
  isSelected: boolean
  status: PropertyStatus
  isEnabled: boolean

  // AI Settings
  aiTone: AITone
  confidenceThreshold: number
  alwaysEscalateTopics: string[]

  // Metrics
  knowledgeCompleteness: number
  aiConfidenceAvg: number
  totalQuestions: number

  // Sync
  lastSyncedAt?: string
  syncError?: string

  // Lifecycle
  createdAt: string
  updatedAt: string
}

export interface Booking {
  id: string
  propertyId: string
  hospitableBookingId: string
  guestName: string
  guestEmail?: string
  guestPhone?: string
  guestCount: number
  sourcePlatform?: string
  checkInDate: string
  checkOutDate: string
  nights: number
  totalPrice?: number
  currency: string
  status: 'confirmed' | 'cancelled' | 'completed'
  createdAt: string
  updatedAt: string
}
