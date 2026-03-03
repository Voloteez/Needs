/**
 * Guest Analytics API
 *
 * Minimal analytics for guest-web.
 * Guests don't need analytics, so this returns null.
 */

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get analytics (stub - guests don't need analytics)
 */
export async function getAnalytics(): Promise<null> {
  return null
}

// =============================================================================
// Service Object Export
// =============================================================================

export const analyticsService = {
  getAnalytics,
}
