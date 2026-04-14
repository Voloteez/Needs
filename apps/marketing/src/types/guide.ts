/**
 * Digital Guest Guide Types
 */

// ============================================================================
// Welcome & Arrival Section
// ============================================================================

export interface WelcomeSection {
  message: string;
  hostName: string;
  hostPhotoUrl?: string;
  tagline?: string;
}

export interface CheckInSection {
  time: string;
  instructions: CheckInStep[];
  address: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
    coordinates?: { lat: number; lng: number };
  };
  directions?: DirectionSet[];
  parking?: ParkingInfo;
}

export interface CheckInStep {
  id: string;
  order: number;
  title: string;
  description: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  isImportant?: boolean;
}

export interface DirectionSet {
  from: string;
  instructions: string;
  estimatedTime?: string;
  mapUrl?: string;
}

export interface ParkingInfo {
  available: boolean;
  type: "free" | "paid" | "street" | "garage" | "none";
  location: string;
  instructions?: string;
  cost?: string;
  permitRequired?: boolean;
}

// ============================================================================
// WiFi & Essentials Section
// ============================================================================

export interface WifiSection {
  networkName: string;
  password: string;
  instructions?: string;
  speed?: string;
  routerLocation?: string;
}

export interface EssentialsSection {
  wifi: WifiSection;
  accessCodes?: AccessCode[];
  items: EssentialItem[];
}

export interface AccessCode {
  name: string;
  code: string;
  instructions?: string;
}

export interface EssentialItem {
  name: string;
  location: string;
  icon?: string;
}

// ============================================================================
// House Manual Section
// ============================================================================

export interface HouseManualSection {
  appliances: ApplianceGuide[];
  rooms?: RoomInfo[];
}

export interface ApplianceGuide {
  id: string;
  name: string;
  icon: string;
  category: "kitchen" | "entertainment" | "climate" | "laundry" | "outdoor" | "other";
  instructions: string;
  tips?: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  brandModel?: string;
  isImportant?: boolean;
}

export interface RoomInfo {
  name: string;
  description?: string;
  features: string[];
  photoUrl?: string;
}

// ============================================================================
// House Rules Section
// ============================================================================

export interface HouseRulesSection {
  rules: HouseRule[];
  quietHours?: {
    start: string;
    end: string;
    description?: string;
  };
  policies: {
    smoking: PolicySetting;
    pets: PolicySetting;
    parties: PolicySetting;
    additionalGuests: PolicySetting;
  };
}

export interface HouseRule {
  id: string;
  text: string;
  icon?: string;
  isStrict?: boolean;
}

export interface PolicySetting {
  allowed: boolean;
  details?: string;
  fee?: string;
}

// ============================================================================
// Check-out Section
// ============================================================================

export interface CheckOutSection {
  time: string;
  tasks: CheckOutTask[];
  keyReturn?: string;
  message?: string;
}

export interface CheckOutTask {
  id: string;
  task: string;
  required: boolean;
  details?: string;
}

// ============================================================================
// Emergency & Contacts Section
// ============================================================================

export interface EmergencySection {
  hostContact: ContactInfo;
  backupContact?: ContactInfo;
  emergencyNumbers: EmergencyNumber[];
  nearbyServices: NearbyService[];
  propertyEmergency?: {
    fireExtinguisher: string;
    firstAidKit: string;
    circuitBreaker: string;
    waterShutoff: string;
    gasShutoff?: string;
  };
}

export interface ContactInfo {
  name: string;
  phone: string;
  email?: string;
  availableHours?: string;
  preferredMethod?: "phone" | "text" | "whatsapp" | "email";
}

export interface EmergencyNumber {
  service: string;
  number: string;
  icon?: string;
}

export interface NearbyService {
  type: "hospital" | "pharmacy" | "police" | "urgent_care" | "vet";
  name: string;
  address: string;
  phone?: string;
  distance: string;
  hours?: string;
  mapUrl?: string;
}

// ============================================================================
// Upsells & Extras Section
// ============================================================================

export interface UpsellsSection {
  items: UpsellItem[];
  directBookingPromo?: {
    code: string;
    discount: string;
    message: string;
  };
}

export interface UpsellItem {
  id: string;
  name: string;
  description: string;
  price: string;
  icon: string;
  category: "checkin" | "checkout" | "service" | "experience" | "rental";
  bookingUrl?: string;
  contactToBook?: boolean;
}

// ============================================================================
// Complete Digital Guide
// ============================================================================

export interface DigitalGuide {
  id: string;
  propertyId: string;
  propertyName: string;
  propertyPhotoUrl?: string;
  welcome: WelcomeSection;
  checkIn: CheckInSection;
  essentials: EssentialsSection;
  houseManual: HouseManualSection;
  houseRules: HouseRulesSection;
  checkOut: CheckOutSection;
  emergency: EmergencySection;
  upsells?: UpsellsSection;
  lastUpdated: string;
  language: string;
  theme?: {
    primaryColor?: string;
    accentColor?: string;
    logoUrl?: string;
  };
}

// ============================================================================
// Guide Section Navigation
// ============================================================================

export type GuideSectionId =
  | "welcome"
  | "checkin"
  | "essentials"
  | "manual"
  | "rules"
  | "checkout"
  | "emergency"
  | "upsells";

export interface GuideNavItem {
  id: GuideSectionId;
  label: string;
  icon: string;
  description: string;
}

export const GUIDE_SECTIONS: GuideNavItem[] = [
  { id: "welcome", label: "Welcome", icon: "house", description: "Hello from your host" },
  { id: "checkin", label: "Check-in", icon: "key", description: "Arrival instructions" },
  { id: "essentials", label: "WiFi & Essentials", icon: "wifi", description: "WiFi, codes & basics" },
  { id: "manual", label: "House Manual", icon: "clipboard", description: "How things work" },
  { id: "rules", label: "House Rules", icon: "shield", description: "Please respect" },
  { id: "checkout", label: "Check-out", icon: "exit", description: "Departure info" },
  { id: "emergency", label: "Emergency", icon: "phone", description: "Contacts & help" },
  { id: "upsells", label: "Extras", icon: "star", description: "Extras & services" },
];

// Default empty guide for new properties
export const DEFAULT_GUIDE: Omit<DigitalGuide, "id" | "propertyId" | "propertyName" | "lastUpdated"> = {
  welcome: {
    message: "",
    hostName: "",
  },
  checkIn: {
    time: "15:00",
    instructions: [],
    address: {
      street: "",
      city: "",
      postalCode: "",
      country: "",
    },
  },
  essentials: {
    wifi: {
      networkName: "",
      password: "",
    },
    items: [],
  },
  houseManual: {
    appliances: [],
  },
  houseRules: {
    rules: [],
    policies: {
      smoking: { allowed: false },
      pets: { allowed: false },
      parties: { allowed: false },
      additionalGuests: { allowed: true },
    },
  },
  checkOut: {
    time: "11:00",
    tasks: [],
  },
  emergency: {
    hostContact: {
      name: "",
      phone: "",
    },
    emergencyNumbers: [
      { service: "Police", number: "17" },
      { service: "Fire", number: "18" },
      { service: "Ambulance", number: "15" },
      { service: "European Emergency", number: "112" },
    ],
    nearbyServices: [],
  },
  language: "en",
};
