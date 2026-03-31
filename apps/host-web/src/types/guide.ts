/**
 * Digital Guest Guide Types
 *
 * Comprehensive types for the guest-facing digital guide that replaces
 * traditional welcome books with an interactive, mobile-first experience.
 */

// ============================================================================
// Welcome & Arrival Section
// ============================================================================

export interface WelcomeSection {
  /** Personalized welcome message from host */
  message: string
  /** Host name to display */
  hostName: string
  /** Host photo URL */
  hostPhotoUrl?: string
  /** Property tagline or subtitle */
  tagline?: string
}

export interface CheckInSection {
  /** Check-in time (e.g., "3:00 PM") */
  time: string
  /** Step-by-step check-in instructions */
  instructions: CheckInStep[]
  /** Address with optional coordinates for maps */
  address: {
    street: string
    city: string
    postalCode: string
    country: string
    coordinates?: {
      lat: number
      lng: number
    }
  }
  /** Directions from common arrival points */
  directions?: DirectionSet[]
  /** Parking information */
  parking?: ParkingInfo
}

export interface CheckInStep {
  id: string
  order: number
  title: string
  description: string
  /** Photo or video URL for this step */
  mediaUrl?: string
  mediaType?: 'image' | 'video'
  /** Important/warning flag */
  isImportant?: boolean
}

export interface DirectionSet {
  from: string // e.g., "Airport", "Train Station"
  instructions: string
  estimatedTime?: string
  mapUrl?: string
}

export interface ParkingInfo {
  available: boolean
  type: 'free' | 'paid' | 'street' | 'garage' | 'none'
  location: string
  instructions?: string
  cost?: string
  permitRequired?: boolean
}

// ============================================================================
// WiFi & Essentials Section
// ============================================================================

export interface WifiSection {
  networkName: string
  password: string
  /** Instructions for connecting */
  instructions?: string
  /** Speed info (e.g., "100 Mbps") */
  speed?: string
  /** Location of router if relevant */
  routerLocation?: string
}

export interface EssentialsSection {
  wifi: WifiSection
  /** Entry codes, lockbox combinations */
  accessCodes?: AccessCode[]
  /** Important items and their locations */
  items: EssentialItem[]
}

export interface AccessCode {
  name: string // e.g., "Front Door", "Building Gate"
  code: string
  instructions?: string
}

export interface EssentialItem {
  name: string // e.g., "Extra towels", "First aid kit"
  location: string
  icon?: string
}

// ============================================================================
// House Manual Section
// ============================================================================

export interface HouseManualSection {
  /** AI-generated prose describing what the property offers */
  accommodationContent?: string
  /** Appliance and amenity instructions */
  appliances: ApplianceGuide[]
  /** Room-specific information */
  rooms?: RoomInfo[]
}

export interface ApplianceGuide {
  id: string
  name: string // e.g., "Coffee Machine", "Smart TV", "Thermostat"
  icon: string
  category: 'kitchen' | 'entertainment' | 'climate' | 'laundry' | 'outdoor' | 'other'
  instructions: string
  /** Tips from host */
  tips?: string
  /** Photo or video showing how to use */
  mediaUrl?: string
  mediaType?: 'image' | 'video'
  /** Brand/model for reference */
  brandModel?: string
  /** Flag for important/safety related appliances */
  isImportant?: boolean
}

export interface RoomInfo {
  name: string
  description?: string
  features: string[]
  photoUrl?: string
}

// ============================================================================
// House Rules Section
// ============================================================================

export interface HouseRulesSection {
  /** Main rules list */
  rules: HouseRule[]
  /** Quiet hours if applicable */
  quietHours?: {
    start: string // e.g., "22:00"
    end: string // e.g., "08:00"
    description?: string
  }
  /** Specific policies */
  policies: {
    smoking: PolicySetting
    pets: PolicySetting
    parties: PolicySetting
    additionalGuests: PolicySetting
  }
}

export interface HouseRule {
  id: string
  text: string
  icon?: string
  isStrict?: boolean // Violations may incur fees
}

export interface PolicySetting {
  allowed: boolean
  details?: string
  fee?: string
}

// ============================================================================
// Check-out Section
// ============================================================================

export interface CheckOutSection {
  /** Check-out time (e.g., "11:00 AM") */
  time: string
  /** Checkout task checklist */
  tasks: CheckOutTask[]
  /** Where to leave keys */
  keyReturn?: string
  /** Final message */
  message?: string
}

export interface CheckOutTask {
  id: string
  task: string
  required: boolean
  details?: string
}

// ============================================================================
// Emergency & Contacts Section
// ============================================================================

export interface EmergencySection {
  /** Primary host contact */
  hostContact: ContactInfo
  /** Backup contact if host unavailable */
  backupContact?: ContactInfo
  /** Local emergency numbers */
  emergencyNumbers: EmergencyNumber[]
  /** Nearby essential services */
  nearbyServices: NearbyService[]
  /** Property-specific emergency info */
  propertyEmergency?: {
    fireExtinguisher: string
    firstAidKit: string
    circuitBreaker: string
    waterShutoff: string
    gasShutoff?: string
  }
}

export interface ContactInfo {
  name: string
  phone: string
  email?: string
  availableHours?: string // e.g., "24/7" or "8am-10pm"
  preferredMethod?: 'phone' | 'text' | 'whatsapp' | 'email'
}

export interface EmergencyNumber {
  service: string // e.g., "Police", "Fire", "Ambulance"
  number: string
  icon?: string
}

export interface NearbyService {
  type: 'hospital' | 'pharmacy' | 'police' | 'urgent_care' | 'vet'
  name: string
  address: string
  phone?: string
  distance: string
  hours?: string
  mapUrl?: string
}

// ============================================================================
// Upsells & Extras Section
// ============================================================================

export interface UpsellsSection {
  /** Available upgrades and services */
  items: UpsellItem[]
  /** Promo code for direct booking */
  directBookingPromo?: {
    code: string
    discount: string
    message: string
  }
}

export interface UpsellItem {
  id: string
  name: string
  description: string
  price: string
  icon: string
  category: 'checkin' | 'checkout' | 'service' | 'experience' | 'rental'
  bookingUrl?: string
  contactToBook?: boolean
}

// ============================================================================
// Complete Digital Guide
// ============================================================================

export interface DigitalGuide {
  id: string
  propertyId: string
  propertyName: string
  propertyPhotoUrl?: string
  /** Multiple property photos for carousel/slideshow */
  propertyPhotos?: string[]

  /** All guide sections */
  welcome: WelcomeSection
  checkIn: CheckInSection
  essentials: EssentialsSection
  houseManual: HouseManualSection
  houseRules: HouseRulesSection
  checkOut: CheckOutSection
  emergency: EmergencySection
  upsells?: UpsellsSection

  /** Guide metadata */
  lastUpdated: string
  language: string

  /** Theme customization */
  theme?: {
    primaryColor?: string
    accentColor?: string
    logoUrl?: string
  }
}

// ============================================================================
// Guide Section Navigation
// ============================================================================

export type GuideSectionId =
  | 'welcome'
  | 'checkin'
  | 'essentials'
  | 'manual'
  | 'rules'
  | 'checkout'
  | 'emergency'
  | 'local'
  | 'upsells'

export interface GuideNavItem {
  id: GuideSectionId
  label: string
  icon: string
  description: string
}

export const GUIDE_SECTIONS: GuideNavItem[] = [
  { id: 'welcome', label: 'Welcome', icon: 'house', description: 'Hello from your host' },
  { id: 'checkin', label: 'Check-in', icon: 'key', description: 'Arrival instructions' },
  { id: 'essentials', label: 'WiFi & Essentials', icon: 'wifi', description: 'WiFi, codes & basics' },
  { id: 'manual', label: 'House Manual', icon: 'clipboard', description: 'How things work' },
  { id: 'rules', label: 'House Rules', icon: 'shield', description: 'Please respect' },
  { id: 'checkout', label: 'Check-out', icon: 'exit', description: 'Departure info' },
  { id: 'emergency', label: 'Emergency', icon: 'phone', description: 'Contacts & help' },
  { id: 'local', label: 'Local Guide', icon: 'mapPin', description: 'Explore the area' },
  { id: 'upsells', label: 'Upsells', icon: 'star', description: 'Extras & services' },
]
