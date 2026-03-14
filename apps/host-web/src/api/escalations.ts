/**
 * Escalations API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/escalations - List pending escalations
 * - GET /v1/escalations/{id} - Get escalation detail
 * - POST /v1/escalations/{id}/resolve - Resolve with response
 */

import { get, post } from './client'
import type { Escalation, EscalationReason, EscalationStatus } from '@/types/escalation'

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendEscalation {
  id: string
  property_id: string
  property_name: string
  guest_session_id: string
  guest_name: string
  trigger_message: string
  trigger_message_id?: string
  reason: EscalationReason
  status: EscalationStatus
  resolved_at?: string
  resolved_by?: string
  resolution_message_id?: string
  knowledge_item_created: boolean
  created_at: string
  updated_at: string
}

interface BackendEscalationStats {
  pending_count: number
  resolved_today: number
  avg_resolution_time_minutes: number
}

// =============================================================================
// Type Mappers
// =============================================================================

function mapEscalation(esc: BackendEscalation): Escalation {
  return {
    id: esc.id,
    propertyId: esc.property_id,
    propertyName: esc.property_name,
    guestSessionId: esc.guest_session_id,
    guestName: esc.guest_name,
    triggerMessageContent: esc.trigger_message,
    triggerMessageId: esc.trigger_message_id,
    reason: esc.reason,
    status: esc.status,
    resolvedAt: esc.resolved_at,
    resolvedBy: esc.resolved_by as 'host' | 'system' | undefined,
    resolutionMessageId: esc.resolution_message_id,
    knowledgeItemCreated: esc.knowledge_item_created,
    createdAt: esc.created_at,
    updatedAt: esc.updated_at,
  }
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * List escalations
 */
export async function listEscalations(params?: {
  propertyId?: string
  status?: EscalationStatus
}): Promise<Escalation[]> {
  const escalations = await get<BackendEscalation[]>('/escalations', {
    property_id: params?.propertyId,
    status: params?.status,
  })
  return escalations.map(mapEscalation)
}

/**
 * Get escalation stats
 */
export async function getEscalationStats(): Promise<{
  pendingCount: number
  resolvedToday: number
  avgResolutionTimeMinutes: number
}> {
  const stats = await get<BackendEscalationStats>('/escalations/stats')
  return {
    pendingCount: stats.pending_count,
    resolvedToday: stats.resolved_today,
    avgResolutionTimeMinutes: stats.avg_resolution_time_minutes,
  }
}

/**
 * Get a single escalation
 */
export async function getEscalation(id: string): Promise<Escalation> {
  const escalation = await get<BackendEscalation>(`/escalations/${id}`)
  return mapEscalation(escalation)
}

/**
 * Resolve an escalation
 */
export async function resolveEscalation(
  id: string,
  data: {
    responseMessage: string
    saveToKnowledge?: boolean
  }
): Promise<Escalation> {
  const escalation = await post<BackendEscalation>(`/escalations/${id}/resolve`, {
    response_message: data.responseMessage,
    save_to_knowledge: data.saveToKnowledge,
  })
  return mapEscalation(escalation)
}

/**
 * Dismiss an escalation (mark as resolved without response)
 */
export async function dismissEscalation(id: string): Promise<Escalation> {
  const escalation = await post<BackendEscalation>(`/escalations/${id}/resolve`, {
    response_message: '',
  })
  return mapEscalation(escalation)
}

// =============================================================================
// Service Object Export
// =============================================================================

export const escalationService = {
  list: listEscalations,
  get: getEscalation,
  getStats: getEscalationStats,
  resolve: resolveEscalation,
  dismiss: dismissEscalation,
}
