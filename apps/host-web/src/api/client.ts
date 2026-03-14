/**
 * Centralized API Client for host-web
 *
 * Per 04-architecture.md:
 * - All success responses wrapped in { data: ... }
 * - All errors follow { error: { code, message, details? } }
 * - All requests include credentials: 'include' for cookie auth
 */

// API base URL from environment, defaults to localhost for development
export const API_BASE = import.meta.env.VITE_API_URL || '/v1'

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: Record<string, unknown>

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

/**
 * Standard API response shape (per 04-architecture.md)
 */
interface ApiResponse<T> {
  data: T
  meta?: {
    total?: number
    page?: number
    per_page?: number
    total_pages?: number
    timestamp?: string
  }
}

/**
 * Error response shape (per 04-architecture.md)
 */
interface ApiErrorResponse {
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
  }
}

/**
 * Process API response - unwraps { data: ... } or throws ApiError
 */
async function handleResponse<T>(response: Response): Promise<T> {
  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type')
  const isJson = contentType?.includes('application/json')

  if (!response.ok) {
    if (isJson) {
      const errorBody = (await response.json()) as ApiErrorResponse
      throw new ApiError(
        response.status,
        errorBody.error?.code || 'UNKNOWN_ERROR',
        errorBody.error?.message || 'An unexpected error occurred',
        errorBody.error?.details
      )
    }
    throw new ApiError(
      response.status,
      'UNKNOWN_ERROR',
      `HTTP ${response.status}: ${response.statusText}`
    )
  }

  if (!isJson) {
    return undefined as T
  }

  const json = (await response.json()) as ApiResponse<T>

  // Unwrap { data: ... } response
  if ('data' in json) {
    return json.data
  }

  // Fallback for non-wrapped responses (legacy compatibility)
  return json as T
}

/**
 * Build request options with default headers and credentials
 */
function buildRequestInit(
  method: string,
  body?: unknown,
  customHeaders?: HeadersInit
): RequestInit {
  const headers: HeadersInit = {
    ...customHeaders,
  }

  if (body !== undefined) {
    ;(headers as Record<string, string>)['Content-Type'] = 'application/json'
  }

  return {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }
}

/**
 * Build URL with query parameters
 */
function buildUrl(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`

  if (!params) return url

  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value))
    }
  }

  const queryString = searchParams.toString()
  return queryString ? `${url}?${queryString}` : url
}

// =============================================================================
// HTTP Method Helpers
// =============================================================================

/**
 * GET request
 */
export async function get<T>(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined | null>
): Promise<T> {
  const url = buildUrl(endpoint, params)
  const response = await fetch(url, buildRequestInit('GET'))
  return handleResponse<T>(response)
}

/**
 * POST request
 */
export async function post<T>(endpoint: string, body?: unknown): Promise<T> {
  const url = buildUrl(endpoint)
  const response = await fetch(url, buildRequestInit('POST', body))
  return handleResponse<T>(response)
}

/**
 * PUT request
 */
export async function put<T>(endpoint: string, body?: unknown): Promise<T> {
  const url = buildUrl(endpoint)
  const response = await fetch(url, buildRequestInit('PUT', body))
  return handleResponse<T>(response)
}

/**
 * PATCH request
 */
export async function patch<T>(endpoint: string, body?: unknown): Promise<T> {
  const url = buildUrl(endpoint)
  const response = await fetch(url, buildRequestInit('PATCH', body))
  return handleResponse<T>(response)
}

/**
 * DELETE request
 */
export async function del<T = void>(endpoint: string): Promise<T> {
  const url = buildUrl(endpoint)
  const response = await fetch(url, buildRequestInit('DELETE'))
  return handleResponse<T>(response)
}

// Export types for consumers
export type { ApiResponse, ApiErrorResponse }
