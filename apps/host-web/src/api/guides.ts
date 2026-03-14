/**
 * Knowledge/Guides API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/properties/{property_id}/knowledge - List knowledge items
 * - POST /v1/properties/{property_id}/knowledge - Create knowledge item
 * - PATCH /v1/properties/{property_id}/knowledge/{id} - Update knowledge item
 * - DELETE /v1/properties/{property_id}/knowledge/{id} - Delete knowledge item
 * - POST /v1/properties/{property_id}/knowledge/generate - AI generate questions
 * - GET /v1/properties/{property_id}/knowledge/gaps - Get knowledge gaps
 * - POST /v1/properties/{property_id}/knowledge/gaps/{gap_id}/resolve - Resolve gap
 */

import { get, post, patch, del } from './client'
import type { KnowledgeItem, KnowledgeGap, KnowledgeSummary } from '@/types/knowledge'

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendKnowledgeItem {
  id: string
  property_id: string
  question: string
  answer?: string
  category: 'critical' | 'amenity' | 'local' | 'house_rules' | 'other'
  is_required: boolean
  source: 'ai_generated' | 'host_added' | 'escalation'
  times_used: number
  last_used_at?: string
  created_at: string
  updated_at: string
}

interface BackendKnowledgeGap {
  id: string
  property_id: string
  guest_session_id?: string
  question: string
  attempts: number
  resolved: boolean
  resolved_at?: string
  created_at: string
}

interface BackendKnowledgeSummary {
  total_items: number
  answered_items: number
  unanswered_items: number
  by_category: Record<string, number>
  required_total: number
  required_answered: number
  can_activate: boolean
  open_gaps: number
  most_asked_gaps: BackendKnowledgeGap[]
}

// =============================================================================
// Type Mappers
// =============================================================================

function mapKnowledgeItem(item: BackendKnowledgeItem): KnowledgeItem {
  return {
    id: item.id,
    propertyId: item.property_id,
    question: item.question,
    answer: item.answer,
    category: item.category,
    isRequired: item.is_required,
    source: item.source,
    timesUsed: item.times_used,
    lastUsedAt: item.last_used_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
  }
}

function mapKnowledgeGap(gap: BackendKnowledgeGap): KnowledgeGap {
  return {
    id: gap.id,
    propertyId: gap.property_id,
    guestSessionId: gap.guest_session_id,
    question: gap.question,
    attempts: gap.attempts,
    resolved: gap.resolved,
    resolvedAt: gap.resolved_at,
    createdAt: gap.created_at,
  }
}

function mapKnowledgeSummary(summary: BackendKnowledgeSummary): KnowledgeSummary {
  return {
    totalItems: summary.total_items,
    answeredItems: summary.answered_items,
    unansweredItems: summary.unanswered_items,
    byCategory: summary.by_category,
    requiredTotal: summary.required_total,
    requiredAnswered: summary.required_answered,
    canActivate: summary.can_activate,
    openGaps: summary.open_gaps,
    mostAskedGaps: summary.most_asked_gaps.map(mapKnowledgeGap),
  }
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * List knowledge items for a property
 */
export async function listKnowledgeItems(
  propertyId: string,
  params?: { category?: string; answered?: boolean }
): Promise<KnowledgeItem[]> {
  const items = await get<BackendKnowledgeItem[]>(
    `/properties/${propertyId}/knowledge`,
    params as Record<string, string | boolean>
  )
  return items.map(mapKnowledgeItem)
}

/**
 * Get knowledge summary for a property
 */
export async function getKnowledgeSummary(propertyId: string): Promise<KnowledgeSummary> {
  const summary = await get<BackendKnowledgeSummary>(`/properties/${propertyId}/knowledge/summary`)
  return mapKnowledgeSummary(summary)
}

/**
 * Get a single knowledge item
 */
export async function getKnowledgeItem(propertyId: string, itemId: string): Promise<KnowledgeItem> {
  const item = await get<BackendKnowledgeItem>(`/properties/${propertyId}/knowledge/${itemId}`)
  return mapKnowledgeItem(item)
}

/**
 * Create a new knowledge item
 */
export async function createKnowledgeItem(
  propertyId: string,
  data: { question: string; answer?: string; category: string }
): Promise<KnowledgeItem> {
  const item = await post<BackendKnowledgeItem>(`/properties/${propertyId}/knowledge`, data)
  return mapKnowledgeItem(item)
}

/**
 * Update a knowledge item
 */
export async function updateKnowledgeItem(
  propertyId: string,
  itemId: string,
  data: { answer?: string; category?: string }
): Promise<KnowledgeItem> {
  const item = await patch<BackendKnowledgeItem>(`/properties/${propertyId}/knowledge/${itemId}`, data)
  return mapKnowledgeItem(item)
}

/**
 * Delete a knowledge item
 */
export async function deleteKnowledgeItem(propertyId: string, itemId: string): Promise<void> {
  await del(`/properties/${propertyId}/knowledge/${itemId}`)
}

/**
 * AI generate starter questions
 */
export async function generateKnowledge(propertyId: string): Promise<{ generated_count: number }> {
  return post<{ generated_count: number }>(`/properties/${propertyId}/knowledge/generate`)
}

/**
 * List knowledge gaps for a property
 */
export async function listKnowledgeGaps(propertyId: string): Promise<KnowledgeGap[]> {
  const gaps = await get<BackendKnowledgeGap[]>(`/properties/${propertyId}/knowledge/gaps`)
  return gaps.map(mapKnowledgeGap)
}

/**
 * Resolve a knowledge gap by creating a knowledge item
 */
export async function resolveKnowledgeGap(
  propertyId: string,
  gapId: string,
  answer: string
): Promise<KnowledgeItem> {
  const item = await post<BackendKnowledgeItem>(
    `/properties/${propertyId}/knowledge/gaps/${gapId}/resolve`,
    { answer }
  )
  return mapKnowledgeItem(item)
}

// =============================================================================
// Digital Guide API Functions
// =============================================================================

interface CreateGuideResponse {
  id: string
  property_id: string
  access_code: string
  content: Record<string, unknown>
  created_at: string
  updated_at: string
}

/**
 * Create or update a digital guide for a property.
 * Calls POST /guides with the guide content.
 */
export async function createDigitalGuide(
  propertyId: string,
  content: Record<string, unknown>
): Promise<CreateGuideResponse> {
  return post<CreateGuideResponse>('/guides', {
    property_id: propertyId,
    content,
    template_id: 'modern-essential',
  })
}

/**
 * Get a digital guide for a property
 */
export async function getDigitalGuide(propertyId: string): Promise<CreateGuideResponse> {
  return get<CreateGuideResponse>('/guides', { property_id: propertyId })
}

// =============================================================================
// Service Object Export (for compatibility)
// =============================================================================

export const guideService = {
  listItems: listKnowledgeItems,
  getSummary: getKnowledgeSummary,
  getItem: getKnowledgeItem,
  createItem: createKnowledgeItem,
  updateItem: updateKnowledgeItem,
  deleteItem: deleteKnowledgeItem,
  generate: generateKnowledge,
  listGaps: listKnowledgeGaps,
  resolveGap: resolveKnowledgeGap,
  // Digital guide functions
  createGuide: createDigitalGuide,
  getGuide: getDigitalGuide,
}
