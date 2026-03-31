export interface Host {
  id: string
  hospitableUserId: string
  email: string
  name: string
  avatarUrl?: string
  language: string
  timezone: string
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface AuthState {
  host: Host | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface OAuthCallbackResult {
  success: boolean
  host?: Host
  error?: string
}

export type AuthProvider = 'google' | 'apple'

export interface LoginResult {
  success: boolean
  host?: Host
  error?: string
}
