import type { Escalation, EscalationStatus, ResolveEscalationData, EscalationStats } from '@/types'
import { mockEscalations } from './mockData'

// Helper to simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// In-memory store for escalations (allows mutations)
let escalations = [...mockEscalations]

export const mockEscalationService = {
  /**
   * Get all escalations with optional status filter
   */
  async getEscalations(status?: EscalationStatus): Promise<Escalation[]> {
    await delay(300)

    let result = [...escalations]

    if (status) {
      result = result.filter((e) => e.status === status)
    }

    // Sort by created date, newest first
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return result
  },

  /**
   * Get a single escalation by ID
   */
  async getEscalation(id: string): Promise<Escalation> {
    await delay(200)

    const escalation = escalations.find((e) => e.id === id)

    if (!escalation) {
      throw new Error(`Escalation ${id} not found`)
    }

    return { ...escalation }
  },

  /**
   * Resolve an escalation
   */
  async resolveEscalation(id: string, data: ResolveEscalationData): Promise<Escalation> {
    await delay(400)

    const index = escalations.findIndex((e) => e.id === id)

    if (index === -1) {
      throw new Error(`Escalation ${id} not found`)
    }

    const now = new Date().toISOString()

    // Update the escalation
    escalations[index] = {
      ...escalations[index],
      status: 'resolved',
      resolvedAt: now,
      resolvedBy: 'host',
      resolutionNotes: data.responseToGuest,
      knowledgeItemCreated: data.saveAsKnowledge,
      updatedAt: now,
    }

    return { ...escalations[index] }
  },

  /**
   * Get escalation statistics
   */
  async getStats(): Promise<EscalationStats> {
    await delay(200)

    const pending = escalations.filter((e) => e.status === 'pending').length
    const resolved = escalations.filter((e) => e.status === 'resolved').length
    const expired = escalations.filter((e) => e.status === 'expired').length

    // Calculate average resolution time for resolved escalations
    const resolvedEscalations = escalations.filter((e) => e.status === 'resolved' && e.resolvedAt)
    let avgResolutionTimeMinutes: number | undefined

    if (resolvedEscalations.length > 0) {
      const totalMinutes = resolvedEscalations.reduce((sum, e) => {
        const created = new Date(e.createdAt).getTime()
        const resolved = new Date(e.resolvedAt!).getTime()
        return sum + (resolved - created) / (1000 * 60)
      }, 0)
      avgResolutionTimeMinutes = totalMinutes / resolvedEscalations.length
    }

    return {
      pending,
      resolved,
      expired,
      total: pending + resolved + expired,
      avgResolutionTimeMinutes,
    }
  },

  /**
   * Reset escalations to initial state (for testing)
   */
  reset() {
    escalations = [...mockEscalations]
  },
}
