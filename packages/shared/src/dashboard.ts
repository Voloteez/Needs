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

export interface DashboardData {
  stats: DashboardStats
  properties: PropertyWithBooking[]
  pendingEscalations: Escalation[]
}
