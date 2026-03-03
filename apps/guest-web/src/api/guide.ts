/**
 * Guest Guide API
 *
 * API calls for digital guide access.
 */

import { get, put } from './client'
import type { DigitalGuide } from '@/types/guide'

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get guide by property ID
 */
export async function getGuideByPropertyId(propertyId: string): Promise<DigitalGuide | null> {
  try {
    interface GuideResponse {
      content: DigitalGuide
    }
    const data = await get<GuideResponse>('/guides', { propertyId })
    return data.content || null
  } catch {
    return null
  }
}

/**
 * Update guide content
 */
export async function updateGuide(
  propertyId: string,
  updates: Partial<DigitalGuide>
): Promise<DigitalGuide> {
  interface GuideResponse {
    content: DigitalGuide
  }
  const data = await put<GuideResponse>(`/guides/${propertyId}`, { content: updates })
  return data.content
}

// =============================================================================
// Service Object Export
// =============================================================================

export const guideService = {
  getByPropertyId: getGuideByPropertyId,
  update: updateGuide,
}
