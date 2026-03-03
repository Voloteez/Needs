/**
 * Guest API Client
 *
 * Centralized HTTP client for guest-web API calls.
 * All API requests go through this module for consistent error handling.
 *
 * Guest endpoints use /v1/guest/* paths which are proxied to the backend.
 */

// =============================================================================
// Configuration
// =============================================================================

export const API_BASE = import.meta.env.VITE_API_URL || '/v1'

// =============================================================================
// Error Handling
// =============================================================================

export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: Record<string, unknown>

  constructor(
    message: string,
    status: number,
    code: string = 'UNKNOWN_ERROR',
    details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

// =============================================================================
// Response Handling
// =============================================================================

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T
  }

  let json: unknown
  try {
    json = await response.json()
  } catch {
    if (!response.ok) {
      throw new ApiError('Request failed', response.status)
    }
    return undefined as T
  }

  if (!response.ok) {
    const errorData = json as { detail?: string; code?: string; message?: string }
    throw new ApiError(
      errorData.detail || errorData.message || 'Request failed',
      response.status,
      errorData.code || 'API_ERROR'
    )
  }

  // Backend wraps responses in { data: ... }
  if (typeof json === 'object' && json !== null && 'data' in json) {
    return (json as { data: T }).data
  }

  return json as T
}

// =============================================================================
// HTTP Methods
// =============================================================================

/**
 * GET request
 */
export async function get<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin)

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value))
      }
    })
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    credentials: 'include',
  })

  return handleResponse<T>(response)
}

/**
 * POST request
 */
export async function post<T>(
  endpoint: string,
  body?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  })

  return handleResponse<T>(response)
}

/**
 * PUT request
 */
export async function put<T>(
  endpoint: string,
  body?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  })

  return handleResponse<T>(response)
}

/**
 * DELETE request
 */
export async function del<T = void>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    credentials: 'include',
  })

  return handleResponse<T>(response)
}
