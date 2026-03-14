import axios from 'axios'
import type { Host, OAuthCallbackResult, AuthProvider, LoginResult } from '@/types'

const API_BASE = import.meta.env.VITE_API_URL || '/v1'

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // Send cookies
})

export const realAuthService = {
  /**
   * Get the OAuth authorization URL for Hospitable
   */
  async getOAuthUrl(): Promise<string> {
    const response = await api.get<{ data: { url: string; state: string } }>('/auth/login')
    // Store state for CSRF validation
    sessionStorage.setItem('oauth_state', response.data.data.state)
    return response.data.data.url
  },

  /**
   * Handle the OAuth callback - the backend handles this via redirect,
   * so this is mainly for error handling or JSON-based flow
   */
  async handleCallback(code: string): Promise<OAuthCallbackResult> {
    try {
      const response = await api.post<{
        data: {
          access_token: string
          token_type: string
          expires_in: number
          host: Host
        }
      }>(`/auth/callback?code=${encodeURIComponent(code)}`)

      return {
        success: true,
        host: response.data.data.host,
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          error: error.response?.data?.detail || 'Authentication failed',
        }
      }
      return {
        success: false,
        error: 'An unexpected error occurred',
      }
    }
  },

  /**
   * Get the current session (check if user is logged in)
   */
  async getSession(): Promise<Host | null> {
    try {
      const response = await api.get<{ data: Host }>('/auth/me')
      return response.data.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return null
      }
      throw error
    }
  },

  /**
   * Log out the current user
   */
  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout')
    } finally {
      // Clear local storage regardless of API success
      localStorage.removeItem('needs-auth-storage')
    }
  },

  /**
   * Email/password login
   *
   * Special handling for new@needs.ai:
   * - Clears all localStorage to simulate fresh start
   * - Backend resets all data for this user
   */
  async emailLogin(email: string, password: string): Promise<LoginResult> {
    try {
      // For demo "new customer" account, clear all local storage first
      if (email === 'new@needs.ai') {
        localStorage.removeItem('needs-auth-storage')
        localStorage.removeItem('needs-guides')
        localStorage.removeItem('needs-google-places-cache')
        localStorage.removeItem('needs-onboarding-draft')
        localStorage.removeItem('needs-onboarding-session')
        localStorage.removeItem('needs-token')
      }

      const response = await api.post<{ data: { host: Host } }>('/auth/login/email', { email, password })
      return { success: true, host: response.data.data.host }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return { success: false, error: error.response?.data?.detail || 'Login failed' }
      }
      return { success: false, error: 'An unexpected error occurred' }
    }
  },

  /**
   * Social provider login - redirects to OAuth flow
   */
  async socialLogin(provider: AuthProvider): Promise<LoginResult> {
    try {
      const response = await api.get<{ data: { url: string } }>(`/auth/login/${provider}`)
      window.location.href = response.data.data.url
      // This won't actually return since we redirect
      return { success: true }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return { success: false, error: error.response?.data?.detail || 'Login failed' }
      }
      return { success: false, error: 'An unexpected error occurred' }
    }
  },

  /**
   * Register a new host account with email/password
   */
  async register(email: string, password: string, name?: string): Promise<LoginResult> {
    try {
      const response = await api.post<{ data: { host: Host } }>('/auth/register', { email, password, name })
      return { success: true, host: response.data.data.host }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return { success: false, error: error.response?.data?.detail || 'Registration failed' }
      }
      return { success: false, error: 'An unexpected error occurred' }
    }
  },

  /**
   * Google OAuth login - sends access token to backend for verification
   */
  async googleLogin(accessToken: string): Promise<LoginResult> {
    try {
      const response = await api.post<{ data: { host: Host } }>('/auth/google', { access_token: accessToken })
      return { success: true, host: response.data.data.host }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return { success: false, error: error.response?.data?.detail || 'Google login failed' }
      }
      return { success: false, error: 'An unexpected error occurred' }
    }
  },
}
