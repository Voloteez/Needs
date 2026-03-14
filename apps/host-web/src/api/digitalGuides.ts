/**
 * Digital Guides API
 *
 * API calls for digital guide management (separate from knowledge items).
 */

import { get, post, put } from './client'
import type { DigitalGuide } from '@/types/guide'

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendGuide {
  id: string
  property_id: string
  access_code: string
  content: DigitalGuide
  created_at: string
  updated_at: string
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Create a new guide for a property
 */
export async function createGuide(
  propertyId: string,
  guide: DigitalGuide
): Promise<{ guide: DigitalGuide; accessCode: string }> {
  const response = await post<BackendGuide>('/guides', {
    property_id: propertyId,
    content: guide,
    template_id: guide.template?.templateId || 'modern-essential',
  })
  return {
    guide: response.content,
    accessCode: response.access_code,
  }
}

/**
 * Get guide by property ID
 */
export async function getGuideByPropertyId(propertyId: string): Promise<DigitalGuide | null> {
  try {
    const response = await get<BackendGuide>('/guides', { property_id: propertyId })
    return response.content
  } catch {
    return null
  }
}

/**
 * Update guide content
 */
export async function updateGuide(
  guideId: string,
  updates: Partial<DigitalGuide>
): Promise<DigitalGuide> {
  const response = await put<BackendGuide>(`/guides/${guideId}`, { content: updates })
  return response.content
}

/**
 * Get guide by access code (for preview)
 */
export async function getGuideByAccessCode(accessCode: string): Promise<DigitalGuide | null> {
  try {
    const response = await get<BackendGuide>(`/guides/access/${accessCode}`)
    return response.content
  } catch {
    return null
  }
}

// =============================================================================
// Service Object Export
// =============================================================================

export const digitalGuideService = {
  create: createGuide,
  getByPropertyId: getGuideByPropertyId,
  update: updateGuide,
  getByAccessCode: getGuideByAccessCode,
}
