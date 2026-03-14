import axios from 'axios'
import type { DashboardStats, PropertyWithGuide, Escalation, GuideSectionStatus } from '@/types'

const API_BASE = import.meta.env.VITE_API_URL || '/v1'

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
})

// Backend response shapes (matching actual backend routes)
interface AnalyticsOverviewResponse {
  data: {
    total_conversations: number
    ai_handled_percent: number
    escalation_rate: number
    avg_confidence: number
    avg_response_time_seconds: number
    top_questions: Array<{ question: string; count: number }>
    knowledge_gaps: Array<{ question: string; count: number }>
  }
}

interface BackendGuideSection {
  section_id: string
  label: string
  icon: string
  has_content: boolean
}

interface PropertyListResponse {
  data: Array<{
    id: string
    name: string
    display_name: string | null
    photo_url: string | null
    photos: string[]
    address_city: string | null
    address_country: string
    is_selected: boolean
    status: string
    is_enabled: boolean
    knowledge_completeness: number
    total_questions: number
    has_active_guest: boolean
    // Guide-specific fields
    guest_link_code: string | null
    qr_code_url: string | null
    guide_status: 'published' | 'draft' | 'empty'
    guide_completeness: number
    guide_sections: BackendGuideSection[]
    created_at: string | null
  }>
  meta?: { total: number }
}

interface EscalationListResponse {
  data: Array<{
    id: string
    property_id: string
    property_name: string | null
    guest_name: string | null
    reason: string
    status: string
    trigger_message_content: string | null
    created_at: string
  }>
}

function mapEscalationListResponse(
  data: EscalationListResponse['data'],
): Escalation[] {
  return data.map((e) => ({
    id: e.id,
    propertyId: e.property_id,
    guestSessionId: '',
    reason: e.reason as Escalation['reason'],
    status: e.status as Escalation['status'],
    knowledgeItemCreated: false,
    createdAt: e.created_at,
    updatedAt: e.created_at,
    propertyName: e.property_name || '',
    guestName: e.guest_name || '',
    triggerMessageContent: e.trigger_message_content || '',
  }))
}

export const realDashboardService = {
  /**
   * Get dashboard statistics from analytics overview endpoint.
   */
  async getStats(): Promise<DashboardStats> {
    const [analyticsRes, propertiesRes, escalationsRes] = await Promise.all([
      api.get<AnalyticsOverviewResponse>('/analytics/overview'),
      api.get<PropertyListResponse>('/properties'),
      api.get<EscalationListResponse>('/escalations', { params: { status: 'pending' } }),
    ])

    const analytics = analyticsRes.data.data
    const properties = propertiesRes.data.data
    const escalations = escalationsRes.data.data

    return {
      totalProperties: properties.length,
      activeProperties: properties.filter((p) => p.status === 'active').length,
      pendingEscalations: escalations.length,
      totalQuestionsThisMonth: analytics.total_conversations,
      aiResolutionRate: analytics.ai_handled_percent,
      averageConfidence: analytics.avg_confidence,
    }
  },

  /**
   * Get properties with guide information for dashboard.
   */
  async getProperties(): Promise<PropertyWithGuide[]> {
    const response = await api.get<PropertyListResponse>('/properties')

    return response.data.data.map((p): PropertyWithGuide => ({
      // Base property fields
      id: p.id,
      hostId: '',
      hospitablePropertyId: '',
      name: p.name,
      displayName: p.display_name || undefined,
      photoUrl: p.photo_url || undefined,
      photos: p.photos || [],
      addressCity: p.address_city || undefined,
      addressCountry: p.address_country,
      isSelected: p.is_selected,
      status: p.status as 'not_activated' | 'pending' | 'activated',
      isEnabled: p.is_enabled,
      knowledgeCompleteness: p.knowledge_completeness,
      totalQuestions: p.total_questions,
      // Booking fields (empty for now)
      currentBooking: undefined,
      upcomingBooking: undefined,
      hasActiveGuest: p.has_active_guest,
      // Guide-specific fields
      guestLinkCode: p.guest_link_code || undefined,
      qrCodeUrl: p.qr_code_url || undefined,
      guideStatus: p.guide_status || 'empty',
      guideCompleteness: p.guide_completeness || 0,
      guideSections: (p.guide_sections || []).map((s): GuideSectionStatus => ({
        sectionId: s.section_id,
        label: s.label,
        icon: s.icon,
        hasContent: s.has_content,
      })),
      guideViewsThisMonth: 0,
      aiQuestionsThisMonth: 0,
      // Required lifecycle fields
      createdAt: p.created_at || new Date().toISOString(),
      updatedAt: p.created_at || new Date().toISOString(),
      // Required fields with defaults
      amenities: [],
      aiTone: 'friendly' as const,
      confidenceThreshold: 70,
      alwaysEscalateTopics: [],
      aiConfidenceAvg: 0,
    }))
  },

  /**
   * Get pending escalations.
   */
  async getPendingEscalations(): Promise<Escalation[]> {
    const response = await api.get<EscalationListResponse>('/escalations', {
      params: { status: 'pending' },
    })
    return mapEscalationListResponse(response.data.data)
  },

  /**
   * Get resolved (answered) escalations.
   */
  async getResolvedEscalations(): Promise<Escalation[]> {
    const response = await api.get<EscalationListResponse>('/escalations', {
      params: { status: 'resolved' },
    })
    return mapEscalationListResponse(response.data.data)
  },

  /**
   * Toggle property enabled status.
   */
  async toggleProperty(propertyId: string, enabled: boolean): Promise<void> {
    await api.post(`/properties/${propertyId}/toggle-enabled`, null, {
      params: { is_enabled: enabled },
    })
  },
}
