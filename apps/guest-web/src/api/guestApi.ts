/**
 * Guest API Client
 *
 * API calls for guest authentication and data fetching.
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/v1'

interface PropertyInfo {
  property_name: string
  photo_url: string | null
  host_name: string | null
  guest_name: string | null
  check_in_date: string | null
  check_out_date: string | null
  has_password: boolean
  requires_verification: boolean
}

interface OtpSentResponse {
  sent: boolean
  message: string
  expires_in_minutes: number
}

interface OtpVerifiedResponse {
  verified: boolean
  has_password: boolean
}

interface PasswordCreatedResponse {
  created: boolean
  message: string
}

interface LoginResponse {
  authenticated: boolean
}

interface EssentialItem {
  question: string
  answer: string
}

interface HomeData {
  property_name: string
  check_in: string
  check_out: string
  check_in_time: string | null
  check_out_time: string | null
  wifi_name: string | null
  wifi_password: string | null
  door_code: string | null
  host_name: string
  host_photo: string | null
  essentials: EssentialItem[]
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'An error occurred' }))
    throw new Error(error.detail || 'An error occurred')
  }
  const json = await response.json()
  return json.data as T
}

/**
 * Get property info by access code (public, no auth required)
 */
export async function getPropertyByCode(accessCode: string): Promise<PropertyInfo> {
  const response = await fetch(`${API_BASE}/guest/property/${accessCode}`, {
    credentials: 'include',
  })
  return handleResponse<PropertyInfo>(response)
}

/**
 * Send OTP to guest's phone
 */
export async function sendOtp(propertyCode: string, phoneLast4: string): Promise<OtpSentResponse> {
  const response = await fetch(`${API_BASE}/guest/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      property_code: propertyCode,
      phone_last4: phoneLast4,
    }),
  })
  return handleResponse<OtpSentResponse>(response)
}

/**
 * Verify OTP - sets session cookie on success
 */
export async function verifyOtp(propertyCode: string, otp: string): Promise<OtpVerifiedResponse> {
  const response = await fetch(`${API_BASE}/guest/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      code: propertyCode,
      otp,
    }),
  })
  return handleResponse<OtpVerifiedResponse>(response)
}

/**
 * Create trip password (requires OTP verification first)
 */
export async function createPassword(code: string, password: string): Promise<PasswordCreatedResponse> {
  const response = await fetch(`${API_BASE}/guest/create-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ code, password }),
  })
  return handleResponse<PasswordCreatedResponse>(response)
}

/**
 * Login with trip password
 */
export async function login(
  code: string,
  password: string
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/guest/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      code,
      password,
    }),
  })
  return handleResponse<LoginResponse>(response)
}

/**
 * Logout - clears session cookie
 */
export async function logout(): Promise<void> {
  await fetch(`${API_BASE}/guest/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}

/**
 * Get home data (requires auth)
 */
export async function getHomeData(): Promise<HomeData> {
  const response = await fetch(`${API_BASE}/guest/home`, {
    credentials: 'include',
  })
  return handleResponse<HomeData>(response)
}

/**
 * Check if current session is authenticated
 * (by trying to fetch home data)
 */
export async function checkAuth(): Promise<boolean> {
  try {
    await getHomeData()
    return true
  } catch {
    return false
  }
}

/**
 * Get digital guide by access code (public, no auth required)
 */
export async function getGuideByCode(accessCode: string): Promise<any> {
  const response = await fetch(`${API_BASE}/guest/guide/${accessCode}`, {
    credentials: 'include',
  })
  return handleResponse(response)
}

/**
 * Send a message directly to the host (creates an escalation; appears in host Alerts).
 * Requires an authenticated guest session (e.g. after OTP or password login).
 */
export async function contactHost(message: string, reason: 'general' | 'urgent' | 'complaint' = 'general'): Promise<{ escalation_id: string; message: string }> {
  const response = await fetch(`${API_BASE}/guest/contact-host`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ message, reason }),
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error((err as { detail?: string }).detail || 'Failed to send message')
  }
  const json = await response.json()
  const data = json.data ?? json
  return { escalation_id: data.escalation_id, message: data.message ?? 'Your message has been sent to the host' }
}
