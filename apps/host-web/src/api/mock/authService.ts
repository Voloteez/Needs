import type { Host, AuthProvider, LoginResult } from '@/types'
import { mockHost, MOCK_USERS } from './mockData'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Auto-seed auth in development for easier testing
// Set to false to test the login flow manually
const AUTO_AUTH_DEV = false

function seedAuthIfNeeded() {
  if (!AUTO_AUTH_DEV) return

  const stored = localStorage.getItem('needs-auth-storage')
  if (!stored) {
    // Seed with mock host data
    localStorage.setItem('needs-auth-storage', JSON.stringify({
      state: {
        host: mockHost,
        isAuthenticated: true,
      },
      version: 0,
    }))
  }
}

// Run on module load
seedAuthIfNeeded()

export const mockAuthService = {
  /**
   * Get the OAuth URL for Hospitable login (mock)
   */
  getOAuthUrl(): string {
    return '/oauth/callback?code=mock-auth-code'
  },

  /**
   * Import property data from an Airbnb listing URL.
   * Parses the listing ID from the URL and returns mock property data
   * simulating what a real scraper (pyairbnb / HasData API) would return.
   */
  async importFromAirbnb(url: string): Promise<{ success: boolean; data?: Record<string, unknown>; error?: string }> {
    await delay(1500) // Simulate scraping delay

    // Extract listing ID from URL
    const match = url.match(/rooms\/(\d+)/)
    if (!match) {
      return { success: false, error: 'Invalid Airbnb URL. Please paste a link like airbnb.com/rooms/12345' }
    }

    const listingId = match[1]

    // Return mock scraped data
    return {
      success: true,
      data: {
        airbnbListingId: listingId,
        name: 'Sunny Downtown Loft',
        description: 'A bright, modern loft in the heart of the city with stunning views.',
        propertyType: 'apartment',
        addressCity: 'Bordeaux',
        addressCountry: 'France',
        bedrooms: 2,
        bathrooms: 1,
        maxGuests: 4,
        amenities: ['wifi', 'kitchen', 'heating', 'washer', 'ac'],
        checkInTime: '15:00',
        checkOutTime: '11:00',
        photoUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400',
        photos: [
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
        ],
      },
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

  /**
   * Email/password login
   */
  async emailLogin(email: string, password: string): Promise<LoginResult> {
    if (!email || !password) {
      return { success: false, error: 'Please enter email and password' }
    }

    const user = MOCK_USERS[email.toLowerCase()]
    if (!user || user.password !== password) {
      return { success: false, error: 'Invalid email or password' }
    }

    // Also call real backend to set JWT cookie (needed for real API routes)
    try {
      await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      })
    } catch {
      // Real backend may not be running — continue with mock auth
    }

    const host = { ...user.host }

    // Store session in localStorage for mock services
    localStorage.setItem('needs-auth-storage', JSON.stringify({
      state: { host, isAuthenticated: true },
      version: 0,
    }))

    return { success: true, host }
  },

  /**
   * Social provider login (Google, Apple) - legacy method
   */
  async socialLogin(_provider: AuthProvider): Promise<LoginResult> {
    await delay(1000) // Simulate OAuth flow

    // Simulate successful login
    const host = { ...mockHost }

    // Store session
    localStorage.setItem('needs-auth-storage', JSON.stringify({
      state: { host, isAuthenticated: true },
      version: 0,
    }))

    return { success: true, host }
  },

  /**
   * Hospitable OAuth login (mock fallback when real backend is unavailable)
   */
  async hospitableLogin(): Promise<LoginResult> {
    await delay(1500) // Simulate OAuth flow

    const host = { ...mockHost }

    // Store session
    localStorage.setItem('needs-auth-storage', JSON.stringify({
      state: { host, isAuthenticated: true },
      version: 0,
    }))

    return { success: true, host }
  },

  /**
   * Google OAuth login - uses access token to fetch user profile
   */
  async googleLogin(accessToken: string): Promise<LoginResult> {
    try {
      // Fetch user info from Google
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!response.ok) {
        return { success: false, error: 'Failed to get Google user info' }
      }

      const googleUser = await response.json()

      // Create host from Google profile
      const host: Host = {
        id: `google_${googleUser.id}`,
        hospitableUserId: '', // Not connected yet
        email: googleUser.email,
        name: googleUser.name,
        avatarUrl: googleUser.picture,
        language: 'en',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      // Store session
      localStorage.setItem('needs-auth-storage', JSON.stringify({
        state: { host, isAuthenticated: true },
        version: 0,
      }))

      return { success: true, host }
    } catch (error) {
      console.error('Google login error:', error)
      return { success: false, error: 'Google login failed' }
    }
  },
}
