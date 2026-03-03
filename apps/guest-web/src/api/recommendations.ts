/**
 * Guest Recommendations API
 *
 * API calls for local recommendations for guests.
 */

import { get } from './client'

// =============================================================================
// Types
// =============================================================================

export interface Recommendation {
  id: string
  name: string
  type: string
  address: string | null
  distance: number | null
  rating: number | null
  photoUrl: string | null
  description: string | null
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get recommendations by access code
 */
export async function getRecommendations(accessCode: string): Promise<Recommendation[]> {
  try {
    return await get<Recommendation[]>(`/guest/recommendations/${accessCode}`)
  } catch {
    return []
  }
}

// =============================================================================
// Service Object Export
// =============================================================================

export const recommendationsService = {
  getRecommendations,
}
