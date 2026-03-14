/**
 * Analytics API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/analytics/overview - Dashboard stats
 * - GET /v1/analytics/conversations - Conversation analytics
 * - GET /v1/analytics/escalations - Escalation analytics
 * - GET /v1/analytics/knowledge - Knowledge analytics
 */

import { get } from './client'

// =============================================================================
// Types
// =============================================================================

export interface AnalyticsOverview {
  totalConversations: number
  aiHandledPercent: number
  escalationRate: number
  avgConfidence: number
  avgResponseTimeSeconds: number
  topQuestions: Array<{ question: string; count: number }>
  knowledgeGaps: Array<{ question: string; count: number }>
}

export interface ConversationAnalytics {
  total: number
  byStatus: Record<string, number>
  byProperty: Array<{ propertyId: string; propertyName: string; count: number }>
  trend: Array<{ date: string; count: number }>
}

export interface EscalationAnalytics {
  total: number
  byReason: Record<string, number>
  byProperty: Array<{ propertyId: string; propertyName: string; count: number }>
  avgResolutionTimeMinutes: number
  trend: Array<{ date: string; count: number }>
}

export interface KnowledgeAnalytics {
  totalItems: number
  answeredItems: number
  unansweredItems: number
  topUsedItems: Array<{ question: string; timesUsed: number }>
  openGaps: number
  byCategory: Record<string, number>
}

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendAnalyticsOverview {
  total_conversations: number
  ai_handled_percent: number
  escalation_rate: number
  avg_confidence: number
  avg_response_time_seconds: number
  top_questions: Array<{ question: string; count: number }>
  knowledge_gaps: Array<{ question: string; count: number }>
}

interface BackendConversationAnalytics {
  total: number
  by_status: Record<string, number>
  by_property: Array<{ property_id: string; property_name: string; count: number }>
  trend: Array<{ date: string; count: number }>
}

interface BackendEscalationAnalytics {
  total: number
  by_reason: Record<string, number>
  by_property: Array<{ property_id: string; property_name: string; count: number }>
  avg_resolution_time_minutes: number
  trend: Array<{ date: string; count: number }>
}

interface BackendKnowledgeAnalytics {
  total_items: number
  answered_items: number
  unanswered_items: number
  top_used_items: Array<{ question: string; times_used: number }>
  open_gaps: number
  by_category: Record<string, number>
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get analytics overview
 */
export async function getAnalyticsOverview(params?: {
  propertyId?: string
  period?: '7d' | '30d' | '90d'
}): Promise<AnalyticsOverview> {
  const data = await get<BackendAnalyticsOverview>('/analytics/overview', {
    property_id: params?.propertyId,
    period: params?.period,
  })
  return {
    totalConversations: data.total_conversations,
    aiHandledPercent: data.ai_handled_percent,
    escalationRate: data.escalation_rate,
    avgConfidence: data.avg_confidence,
    avgResponseTimeSeconds: data.avg_response_time_seconds,
    topQuestions: data.top_questions,
    knowledgeGaps: data.knowledge_gaps,
  }
}

/**
 * Get conversation analytics
 */
export async function getConversationAnalytics(params?: {
  propertyId?: string
  period?: '7d' | '30d' | '90d'
}): Promise<ConversationAnalytics> {
  const data = await get<BackendConversationAnalytics>('/analytics/conversations', {
    property_id: params?.propertyId,
    period: params?.period,
  })
  return {
    total: data.total,
    byStatus: data.by_status,
    byProperty: data.by_property.map((p) => ({
      propertyId: p.property_id,
      propertyName: p.property_name,
      count: p.count,
    })),
    trend: data.trend,
  }
}

/**
 * Get escalation analytics
 */
export async function getEscalationAnalytics(params?: {
  propertyId?: string
  period?: '7d' | '30d' | '90d'
}): Promise<EscalationAnalytics> {
  const data = await get<BackendEscalationAnalytics>('/analytics/escalations', {
    property_id: params?.propertyId,
    period: params?.period,
  })
  return {
    total: data.total,
    byReason: data.by_reason,
    byProperty: data.by_property.map((p) => ({
      propertyId: p.property_id,
      propertyName: p.property_name,
      count: p.count,
    })),
    avgResolutionTimeMinutes: data.avg_resolution_time_minutes,
    trend: data.trend,
  }
}

/**
 * Get knowledge analytics
 */
export async function getKnowledgeAnalytics(params?: {
  propertyId?: string
}): Promise<KnowledgeAnalytics> {
  const data = await get<BackendKnowledgeAnalytics>('/analytics/knowledge', {
    property_id: params?.propertyId,
  })
  return {
    totalItems: data.total_items,
    answeredItems: data.answered_items,
    unansweredItems: data.unanswered_items,
    topUsedItems: data.top_used_items.map((i) => ({
      question: i.question,
      timesUsed: i.times_used,
    })),
    openGaps: data.open_gaps,
    byCategory: data.by_category,
  }
}

// =============================================================================
// Combined Analytics
// =============================================================================

export interface CombinedAnalytics {
  overview: AnalyticsOverview
  dailyMetrics: ConversationAnalytics['trend']
  topQuestions: AnalyticsOverview['topQuestions']
  propertyPerformance: ConversationAnalytics['byProperty']
  categoryBreakdown: KnowledgeAnalytics['byCategory']
}

/**
 * Get combined analytics (for dashboard)
 */
export async function getAnalytics(params?: {
  propertyId?: string
  period?: '7d' | '30d' | '90d'
}): Promise<CombinedAnalytics | null> {
  try {
    const [overview, conversations, knowledge] = await Promise.all([
      getAnalyticsOverview(params),
      getConversationAnalytics(params),
      getKnowledgeAnalytics({ propertyId: params?.propertyId }),
    ])

    return {
      overview,
      dailyMetrics: conversations.trend,
      topQuestions: overview.topQuestions,
      propertyPerformance: conversations.byProperty,
      categoryBreakdown: knowledge.byCategory,
    }
  } catch {
    return null
  }
}

// =============================================================================
// Service Object Export
// =============================================================================

export const analyticsService = {
  getOverview: getAnalyticsOverview,
  getConversations: getConversationAnalytics,
  getEscalations: getEscalationAnalytics,
  getKnowledge: getKnowledgeAnalytics,
  getAnalytics,
}
