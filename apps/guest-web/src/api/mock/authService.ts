import type { Host, OAuthCallbackResult } from '@/types'
import { mockHost } from './mockData'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockAuthService = {
  /**
   * Get the OAuth authorization URL for Hospitable
   */
  getOAuthUrl(): string {
    // In mock mode, redirect directly to callback with fake code
    const callbackUrl = `${window.location.origin}/host/oauth/callback`
    return `${callbackUrl}?code=mock_auth_code_123&state=mock_state`
  },

  /**
   * Handle the OAuth callback and exchange code for session
   */
  async handleCallback(code: string): Promise<OAuthCallbackResult> {
    await delay(800) // Simulate API call

    if (!code || code === 'error') {
      return {
        success: false,
        error: 'Invalid authorization code',
      }
    }

    // In mock mode, always return the mock host
    return {
      success: true,
      host: mockHost,
    }
  },

  /**
   * Get the current session (check if user is logged in)
   */
  async getSession(): Promise<Host | null> {
    await delay(300) // Simulate API call

    // Check if we have a stored session
    const stored = localStorage.getItem('needs-auth-storage')
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (parsed.state?.isAuthenticated && parsed.state?.host) {
          return parsed.state.host
        }
      } catch {
        // Invalid stored data
      }
    }

    return null
  },

  /**
   * Log out the current user
   */
  async logout(): Promise<void> {
    await delay(200) // Simulate API call
    localStorage.removeItem('needs-auth-storage')
  },
}
