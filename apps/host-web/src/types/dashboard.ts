import type { Property, Booking } from './property'
import type { Escalation } from './escalation'

export interface DashboardStats {
  totalProperties: number
  activeProperties: number
  pendingEscalations: number
  totalQuestionsThisMonth: number
  aiResolutionRate: number
  averageConfidence: number
}

export interface PropertyWithBooking extends Property {
  currentBooking?: Booking
  upcomingBooking?: Booking
  hasActiveGuest: boolean
}

export interface GuideSectionStatus {
  sectionId: string
  label: string
  icon: string
  hasContent: boolean
}

export interface PropertyWithGuide extends PropertyWithBooking {
  guideStatus: 'published' | 'draft' | 'empty'
  guideCompleteness: number
  guideSections: GuideSectionStatus[]
  guideViewsThisMonth: number
  aiQuestionsThisMonth: number
}

export interface DashboardData {
  stats: DashboardStats
  properties: PropertyWithGuide[]
  pendingEscalations: Escalation[]
}
