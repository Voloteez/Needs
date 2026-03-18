import type { Host, Property, Booking, Escalation, PropertyWithBooking, PropertyWithGuide, GuideSectionStatus } from '@/types'
import { GUIDE_SECTIONS } from '@/types/guide'

export const mockHost: Host = {
  id: 'host-001',
  hospitableUserId: 'hosp-user-123',
  email: 'marie.dupont@example.com',
  name: 'Marie Dupont',
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marie',
  language: 'fr',
  timezone: 'Europe/Paris',
  lastLoginAt: new Date().toISOString(),
  createdAt: '2025-01-15T10:00:00Z',
  updatedAt: new Date().toISOString(),
}

export const mockNewHost: Host = {
  id: 'host-002',
  hospitableUserId: '',
  email: 'new@needs.ai',
  name: 'Sarah Chen',
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
  language: 'en',
  timezone: 'America/New_York',
  lastLoginAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

export const MOCK_USERS: Record<string, { host: Host; password: string }> = {
  'gaspard@needs.ai': { host: mockHost, password: 'Needs2026!' },
  'new@needs.ai': { host: mockNewHost, password: 'Needs2026!' },
}

/**
 * Read the current host ID from the auth store in localStorage.
 * Returns 'host-001' as fallback (Gaspard).
 */
export function getCurrentHostId(): string {
  try {
    const stored = localStorage.getItem('needs-auth-storage')
    if (stored) {
      const parsed = JSON.parse(stored)
      if (parsed.state?.host?.id) {
        return parsed.state.host.id
      }
    }
  } catch {
    // ignore parse errors
  }
  return 'host-001'
}

export function addMockProperty(property: Property): void {
  mockProperties.push(property)
}

export function removeMockProperty(propertyId: string): void {
  const index = mockProperties.findIndex(p => p.id === propertyId)
  if (index !== -1) mockProperties.splice(index, 1)
}

export const mockProperties: Property[] = []

export const mockBookings: Booking[] = []

export const mockEscalations: Escalation[] = []

export function getPropertiesWithBookings(_hostId?: string): PropertyWithBooking[] {
  const today = new Date().toISOString().split('T')[0]

  return mockProperties.map((property) => {
    const propertyBookings = mockBookings.filter((b) => b.propertyId === property.id)
    const currentBooking = propertyBookings.find(
      (b) => b.checkInDate <= today && b.checkOutDate > today && b.status === 'confirmed'
    )
    const upcomingBooking = propertyBookings.find(
      (b) => b.checkInDate > today && b.status === 'confirmed'
    )

    return {
      ...property,
      currentBooking,
      upcomingBooking,
      hasActiveGuest: !!currentBooking,
    }
  })
}

// ── Guide engagement data (populated at runtime when properties are created) ──

const mockGuideEngagement: Record<string, { views: number; sectionsPerVisit: number; aiQuestions: number }> = {}

const mockFilledSections: Record<string, string[]> = {}

function getGuideSections(propertyId: string): GuideSectionStatus[] {
  const filled = mockFilledSections[propertyId] ?? []
  return GUIDE_SECTIONS.map((s) => ({
    sectionId: s.id,
    label: s.label,
    icon: s.icon,
    hasContent: filled.includes(s.id),
  }))
}

export function getPropertiesWithGuides(hostId?: string): PropertyWithGuide[] {
  const base = getPropertiesWithBookings(hostId)

  return base.map((property) => {
    const sections = getGuideSections(property.id)
    const filledCount = sections.filter((s) => s.hasContent).length
    const completeness = Math.round((filledCount / sections.length) * 100)
    const engagement = mockGuideEngagement[property.id] ?? { views: 0, sectionsPerVisit: 0, aiQuestions: 0 }
    const isActivated = property.status === 'activated' && property.isEnabled

    return {
      ...property,
      guideStatus: isActivated ? 'published' as const : completeness > 0 ? 'draft' as const : 'empty' as const,
      guideCompleteness: completeness,
      guideSections: sections,
      guideViewsThisMonth: engagement.views,
      aiQuestionsThisMonth: engagement.aiQuestions,
    }
  })
}
