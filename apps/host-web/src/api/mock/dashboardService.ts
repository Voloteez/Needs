import type { DashboardStats, PropertyWithGuide, Escalation } from '@/types'
import { mockEscalations, getPropertiesWithGuides } from './mockData'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Mock escalation content bound to the first property so the Alerts section has sample data. */
function getMockContentEscalations(status: 'pending' | 'resolved'): Escalation[] {
  const properties = getPropertiesWithGuides()
  const property = properties[0]
  if (!property) return []

  const base = {
    propertyId: property.id,
    propertyName: property.displayName || property.name,
    guestSessionId: 'guest-mock-1',
    reason: 'guest_requested' as const,
    knowledgeItemCreated: false,
    updatedAt: new Date().toISOString(),
  }

  const pending: Escalation[] = [
    {
      ...base,
      id: 'esc-mock-pending-1',
      status: 'pending',
      guestName: 'Ben',
      triggerMessageContent: 'Where is the spare toilet paper?',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ]

  const resolved: Escalation[] = [
    {
      ...base,
      id: 'esc-mock-resolved-1',
      status: 'resolved',
      guestName: 'Hayley',
      triggerMessageContent: 'The bathroom tap has a leak.',
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedBy: 'host',
    },
    {
      ...base,
      id: 'esc-mock-resolved-2',
      status: 'resolved',
      guestName: 'Sarah',
      triggerMessageContent: 'Do you have any more herbal tea?',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedBy: 'host',
    },
    {
      ...base,
      id: 'esc-mock-resolved-3',
      status: 'resolved',
      guestName: 'John',
      triggerMessageContent: 'There is so much noise outside.',
      createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedBy: 'host',
    },
    {
      ...base,
      id: 'esc-mock-resolved-4',
      status: 'resolved',
      guestName: 'Xiao',
      triggerMessageContent: 'Is there any more spare cutlery?',
      createdAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedBy: 'host',
    },
    {
      ...base,
      id: 'esc-mock-resolved-5',
      status: 'resolved',
      guestName: 'Sam',
      triggerMessageContent: 'The blind is broken and the sun is beaming through the window.',
      createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(),
      resolvedBy: 'host',
    },
  ]

  return status === 'pending' ? pending : resolved
}

export const mockDashboardService = {
  /**
   * Get dashboard statistics
   */
  async getStats(): Promise<DashboardStats> {
    await delay(400)

    const properties = getPropertiesWithGuides()
    const activeProperties = properties.filter(
      (p) => p.isSelected && p.status === 'activated' && p.isEnabled
    )

    const pendingCount = mockEscalations.filter((e) => e.status === 'pending').length
    const pendingFromMockContent = pendingCount > 0 ? 0 : getMockContentEscalations('pending').length
    return {
      totalProperties: properties.length,
      activeProperties: activeProperties.length,
      pendingEscalations: pendingCount + pendingFromMockContent,
      totalQuestionsThisMonth: 89,
      aiResolutionRate: 94,
      averageConfidence: 85,
    }
  },

  /**
   * Get properties with guide data
   */
  async getProperties(): Promise<PropertyWithGuide[]> {
    await delay(500)
    return getPropertiesWithGuides()
  },

  /**
   * Get pending escalations
   */
  async getPendingEscalations(): Promise<Escalation[]> {
    await delay(300)
    const fromMock = mockEscalations.filter((e) => e.status === 'pending')
    if (fromMock.length > 0) return fromMock
    return getMockContentEscalations('pending')
  },

  /**
   * Get resolved (answered) escalations
   */
  async getResolvedEscalations(): Promise<Escalation[]> {
    await delay(200)
    const fromMock = mockEscalations.filter((e) => e.status === 'resolved')
    if (fromMock.length > 0) return fromMock
    return getMockContentEscalations('resolved')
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
