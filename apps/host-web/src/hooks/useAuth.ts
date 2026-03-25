import { useEffect, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { authService } from '@/api'
import type { Host, AuthProvider, LoginResult } from '@/types'

const SESSION_QUERY_KEY = ['session'] as const

export function useAuth() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [isLoggingIn, setIsLoggingIn] = useState(false)

  // Session query - this is the single source of truth
  const {
    data: host,
    isLoading: isCheckingSession,
    isFetched,
  } = useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: () => authService.getSession(),
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: false,
  })

  // Derive auth state from query data
  const isAuthenticated = !!host
  const isLoading = !isFetched

  // Helper to update session in cache
  const setSession = useCallback(
    (newHost: Host | null) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, newHost)
    },
    [queryClient]
  )

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      queryClient.setQueryData(SESSION_QUERY_KEY, null)
      queryClient.clear()
      localStorage.removeItem('needs-auth-storage')
      navigate('/login', { replace: true })
    },
  })

  // Login function - handles both sync and async getOAuthUrl
  const login = useCallback(async () => {
    setIsLoggingIn(true)
    try {
      const url = await Promise.resolve(authService.getOAuthUrl())
      window.location.href = url
    } catch (error) {
      console.error('Failed to get OAuth URL:', error)
      setIsLoggingIn(false)
    }
  }, [])

  // Email/password login
  const emailLogin = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      setIsLoggingIn(true)
      try {
        const result = await authService.emailLogin(email, password)
        if (result.success && result.host) {
          setSession(result.host)
        }
        return result
      } finally {
        setIsLoggingIn(false)
      }
    },
    [setSession]
  )

  // Social login (Google, Apple) - legacy method
  const socialLogin = useCallback(
    async (provider: AuthProvider): Promise<LoginResult> => {
      setIsLoggingIn(true)
      try {
        const result = await authService.socialLogin(provider)
        if (result.success && result.host) {
          setSession(result.host)
        }
        return result
      } finally {
        setIsLoggingIn(false)
      }
    },
    [setSession]
  )

  // Google OAuth login with access token
  const googleLogin = useCallback(
    async (accessToken: string): Promise<LoginResult> => {
      setIsLoggingIn(true)
      try {
        const result = await authService.googleLogin(accessToken)
        if (result.success && result.host) {
          setSession(result.host)
        }
        return result
      } finally {
        setIsLoggingIn(false)
      }
    },
    [setSession]
  )

  // Hospitable OAuth login (mock fallback when real backend is unavailable)
  const hospitableLogin = useCallback(async (): Promise<LoginResult> => {
    setIsLoggingIn(true)
    try {
      const result = await authService.hospitableLogin()
      if (result.success && result.host) {
        setSession(result.host)
      }
      return result
    } finally {
      setIsLoggingIn(false)
    }
  }, [setSession])

  return {
    host: host ?? null,
    isAuthenticated,
    isLoading: isLoading || isCheckingSession,
    login,
    emailLogin,
    socialLogin,
    googleLogin,
    hospitableLogin,
    isLoggingIn,
    logout: () => logoutMutation.mutate(),
    isLoggingOut: logoutMutation.isPending,
    setSession, // Exposed for OAuth callback pages
  }
}

export function useRequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  return { isAuthenticated, isLoading }
}
