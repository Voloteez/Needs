import type { DashboardStats, PropertyWithBooking, Escalation } from '@/types'
import { mockEscalations, getPropertiesWithBookings } from './mockData'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockDashboardService = {
  /**
   * Get dashboard statistics
   */
  async getStats(): Promise<DashboardStats> {
    await delay(400)

    const properties = getPropertiesWithBookings()
    const activeProperties = properties.filter(
      (p) => p.isSelected && p.status === 'activated' && p.isEnabled
    )

    return {
      totalProperties: properties.length,
      activeProperties: activeProperties.length,
      pendingEscalations: mockEscalations.filter((e) => e.status === 'pending').length,
      totalQuestionsThisMonth: 89,
      aiResolutionRate: 94,
      averageConfidence: 85,
    }
  },

  /**
   * Get properties with their current/upcoming bookings
   */
  async getProperties(): Promise<PropertyWithBooking[]> {
    await delay(500)
    return getPropertiesWithBookings()
  },

  /**
   * Get pending escalations
   */
  async getPendingEscalations(): Promise<Escalation[]> {
    await delay(300)
    return mockEscalations.filter((e) => e.status === 'pending')
  },

  /**
   * Toggle property enabled status
   */
  async toggleProperty(propertyId: string, enabled: boolean): Promise<void> {
    await delay(200)
    // In real implementation, this would update the backend
    console.log(`Toggle property ${propertyId} to ${enabled}`)
  },
}
