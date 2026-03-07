import { useEffect, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { authService } from '@/services'
import type { Host } from '@/types'

const SESSION_QUERY_KEY = ['session'] as const

export function useAuth() {
  const queryClient = useQueryClient()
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
      // Clear localStorage auth storage (legacy cleanup)
      localStorage.removeItem('needs-auth-storage')
    },
  })

  // Login function - handles both sync and async getOAuthUrl
  const login = useCallback(async () => {
    setIsLoggingIn(true)
    try {
      const urlOrPromise = authService.getOAuthUrl()
      const url = urlOrPromise instanceof Promise ? await urlOrPromise : urlOrPromise
      window.location.href = url
    } catch (error) {
      console.error('Failed to get OAuth URL:', error)
      setIsLoggingIn(false)
    }
  }, [])

  return {
    host: host ?? null,
    isAuthenticated,
    isLoading: isLoading || isCheckingSession,
    login,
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
      navigate('/host/login', { replace: true })
    }
  }, [isAuthenticated, isLoading, navigate])

  return { isAuthenticated, isLoading }
}
