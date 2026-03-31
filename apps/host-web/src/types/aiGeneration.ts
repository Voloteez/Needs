/**
 * AI Guide Generation Types
 *
 * Types for AI-powered guide content generation from Airbnb listings.
 */

export type GuideSectionType = 'welcome' | 'rules' | 'manual' | 'checkin' | 'checkout' | 'accommodation'

export interface GeneratedGuideSection {
  /** Which section this content is for */
  section: GuideSectionType
  /** The generated content (markdown or plain text) */
  content: string
  /** AI confidence score (0-1) */
  confidence: number
  /** Whether this section needs manual host input */
  needsInput: boolean
  /** List of placeholders in the content that need to be filled */
  placeholders?: string[]
}

export type GuestProfile = 'couples' | 'families' | 'business' | 'friends' | 'solo' | 'other'

export type LocalFocus = 'dining' | 'culture' | 'outdoors' | 'nightlife' | 'shopping' | 'transport'

export interface AIGenerationPreferences {
  /** Who typically stays at this property */
  guestProfile: GuestProfile[]
  /** Custom guest profile text when "other" is selected */
  guestProfileOther?: string
  /** What local content to emphasize */
  localFocus: LocalFocus[]
  /** Hosting style */
  hostingStyle: 'personal' | 'automated'
  /** Content detail level */
  detailLevel: 'simple' | 'standard' | 'comprehensive'
  /** Overall vibe/tone */
  vibe: 'friendly' | 'professional' | 'warm' | 'casual'
}

export interface AIGenerationContext {
  /** Property details from Airbnb */
  propertyName: string
  propertyType: 'house' | 'apartment' | 'condo' | 'villa' | 'other'
  description: string
  amenities: string[]
  houseRules?: string
  location: {
    city: string
    country: string
    address?: string
  }
  /** Host information */
  hostName: string
  hostPhoto?: string
  /** Host preferences for content generation */
  preferences?: AIGenerationPreferences
}

export interface AIGenerationResult {
  /** Generated sections */
  sections: GeneratedGuideSection[]
  /** Complete customization (colors, template, etc.) */
  customization: {
    templateId: string
    colors: {
      primary: string
      accent: string
      background: string
    }
    bookletTitle: string
    bookletSubtitle: string
  }
  /** Which modules should be enabled */
  enabledModules: string[]
  /** Generated data for each module */
  moduleData: Record<string, Record<string, unknown>>
  /** Overall completeness score (0-100) */
  completenessScore: number
  /** Any errors or warnings */
  errors?: Array<{
    section: GuideSectionType
    message: string
  }>
}

export interface AIGenerationProgress {
  /** Current step in generation process */
  step: 'initializing' | 'analyzing' | 'generating' | 'validating' | 'complete' | 'error'
  /** Progress percentage (0-100) */
  progress: number
  /** Current status message to show user */
  message: string
  /** Which section is currently being generated */
  currentSection?: GuideSectionType
}

/**
 * User edits made in the preview dialog before applying
 */
export interface SectionEdit {
  section: GuideSectionType
  /** Edited content */
  content: string
  /** Whether this section should be included when applying */
  included: boolean
}
