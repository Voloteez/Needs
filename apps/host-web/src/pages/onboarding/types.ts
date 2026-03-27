import type { TemplateColorScheme } from '@/types/template'
import type { AIGenerationResult } from '@/types/aiGeneration'

export type FontFamily = 'Inter' | 'Poppins' | 'Playfair Display' | 'Montserrat' | 'Lora' | 'Raleway' | 'Oswald' | 'Merriweather'
export type FontWeight = 'light' | 'regular' | 'medium' | 'bold'
export type FontStyle = 'normal' | 'italic'
export type BackgroundType = 'color' | 'image'
export type OpacityLevel = 0 | 25 | 50 | 80 | 100
export type RadiusLevel = 'none' | 'low' | 'medium' | 'high' | 'very-high'
export type ShadowLevel = 'none' | 'low' | 'medium' | 'high' | 'very-high'

export type GuideModuleId = 'wifi' | 'digicode' | 'around-me' | 'useful-numbers'
  | 'practical-info' | 'guestbook' | 'arrival-info' | 'departure-info'
  | 'welcome-message' | 'check-in' | 'check-out'

export interface TypographyConfig {
  fontFamily: FontFamily
  fontWeight: FontWeight
  fontStyle: FontStyle
  color: string
}

export interface BackgroundConfig {
  type: BackgroundType
  color: string
  imageUrl: string
}

export interface ModuleStyling {
  titleFont: FontFamily
  titleWeight: FontWeight
  titleColor: string
  iconColor: string
  backgroundColor: string
  backgroundOpacity: OpacityLevel
  cornerRadius: RadiusLevel
  shadow: ShadowLevel
  shadowColor: string
}

export interface WelcomeMessageStyling {
  textColor: string
  backgroundColor: string
  closeButtonColor: string
}

export interface GuideModuleState {
  id: GuideModuleId
  enabled: boolean
  order: number
  data: Record<string, unknown>
}

export interface ModuleFieldDefinition {
  name: string
  label: string
  type: 'text' | 'textarea' | 'time' | 'toggle' | 'list'
  placeholder?: string
}

export interface ModuleDefinition {
  id: GuideModuleId
  label: string
  icon: string
  description: string
  fields: ModuleFieldDefinition[]
}

export interface OnboardingCustomization {
  bookletTitle: string
  bookletSubtitle: string
  profilePictureUrl: string
  logoUrl: string
  useAccountProfilePicture: boolean
  templateId: string
  colorOverrides: Partial<TemplateColorScheme>
  background: BackgroundConfig
  titleTypography: TypographyConfig
  subtitleTypography: TypographyConfig
  moduleStyling: ModuleStyling
  welcomeMessageStyling: WelcomeMessageStyling
}

export interface OnboardingState {
  step: 1 | 2 | 3 | 4
  property: {
    name: string
    displayName: string
    propertyType: 'apartment' | 'house' | 'villa'
    addressStreet: string
    addressCity: string
    addressPostalCode: string
    addressCountry: string
    bedrooms: number
    bathrooms: number
    maxGuests: number
    photoUrl: string
    photos: string[]
    airbnbListingUrl: string
    source: 'airbnb' | 'hospitable' | 'manual' | ''
    latitude?: number
    longitude?: number
    amenities?: string[]
    description?: string
    houseRules?: string
  }
  customization: OnboardingCustomization
  modules: GuideModuleState[]
  aiGeneration?: {
    result: AIGenerationResult
    appliedToGuide: boolean
  }
}

export type ModuleCategory = 'essential' | 'practical' | 'personal'
