import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { authService } from '@/api'

// Use the same pattern as client.ts - VITE_API_URL includes /v1
const API_BASE = import.meta.env.VITE_API_URL || '/v1'

export function OAuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(true)

  useEffect(() => {
    const processCallback = async () => {
      const success = searchParams.get('success')
      const errorParam = searchParams.get('error')
      const errorMessage = searchParams.get('message')
      const code = searchParams.get('code')

      // Check if this is a property import flow (set by AddPropertyStep before redirect)
      const flow = sessionStorage.getItem('hospitable_flow')
      const isPropertyImport = flow === 'property-import'

      // Handle error from Hospitable or backend
      if (errorParam) {
        sessionStorage.removeItem('hospitable_flow')
        setError(errorMessage || searchParams.get('error_description') || 'Authentication failed')
        setIsProcessing(false)
        return
      }

      // Property import flow: exchange code via properties endpoint
      if (isPropertyImport && code) {
        sessionStorage.removeItem('hospitable_flow')
        try {
          const response = await fetch(
            `${API_BASE}/properties/connect-hospitable`,
            {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code }),
            }
          )

          if (!response.ok) {
            const data = await response.json().catch(() => null)
            throw new Error(data?.detail || `Connection failed (${response.status})`)
          }

          const data = await response.json()
          const properties = data?.data || []

          // Store imported properties for the onboarding page to pick up
          sessionStorage.setItem('hospitable_properties', JSON.stringify(properties))

          queryClient.invalidateQueries({ queryKey: ['properties'] })
          navigate('/onboarding', { replace: true })
          return
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Failed to connect Hospitable'
          setError(message)
          setIsProcessing(false)
          return
        }
      }

      // Backend already set the cookie (direct redirect flow)
      if (success === 'true') {
        try {
          const host = await authService.getSession()
          if (host) {
            queryClient.setQueryData(['session'], host)
            navigate('/dashboard', { replace: true })
            return
          }
        } catch {
          // Fall through to error
        }
        setError('Failed to load user session')
        setIsProcessing(false)
        return
      }

      // Login flow: forward authorization code to backend auth callback
      if (code) {
        try {
          const response = await fetch(
            `${API_BASE}/auth/callback?code=${encodeURIComponent(code)}`,
            {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
            }
          )

          if (!response.ok) {
            const data = await response.json().catch(() => null)
            throw new Error(data?.detail || `Authentication failed (${response.status})`)
          }

          const data = await response.json()
          const hostData = data?.data?.host

          if (hostData) {
            // Store the token if provided
            if (data?.data?.access_token) {
              localStorage.setItem('needs-token', data.data.access_token)
            }

            // Map backend host to frontend Host type
            const host = {
              id: hostData.id,
              airbnbUserId: hostData.hospitable_user_id || '',
              email: hostData.email,
              name: hostData.name,
              avatarUrl: hostData.avatar_url,
              language: hostData.language || 'en',
              timezone: hostData.timezone || 'UTC',
              createdAt: hostData.created_at || new Date().toISOString(),
              updatedAt: hostData.updated_at || new Date().toISOString(),
            }

            // Set session in TanStack Query cache
            queryClient.setQueryData(['session'], host)
            navigate('/dashboard', { replace: true })
            return
          }

          throw new Error('No host data in response')
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Authentication failed'
          setError(message)
          setIsProcessing(false)
          return
        }
      }

      // No valid params
      setError('Invalid callback - no authorization code received')
      setIsProcessing(false)
    }

    processCallback()
  }, [searchParams, navigate, queryClient])

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Connecting your Airbnb...</CardTitle>
            <CardDescription>Please wait while we import your listings</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5 p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-destructive">Connection Failed</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            <Button onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}
