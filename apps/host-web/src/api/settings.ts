/**
 * Settings API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/settings - Get host settings
 * - PATCH /v1/settings - Update settings
 * - GET /v1/settings/billing - Get billing info
 * - GET /v1/settings/account - Get account info
 */

import { get, patch, post } from './client'
import type {
  UserSettings,
  UpdateProfileRequest,
  UpdateAISettingsRequest,
  UpdateNotificationsRequest,
} from '@/types/settings'

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendSettings {
  notification_email: boolean
  notification_push: boolean
  default_confidence_threshold: number
  language?: string
  timezone?: string
}

interface BackendBillingInfo {
  plan: string
  status: string
  properties_count: number
  next_billing_date?: string
  amount?: number
  currency?: string
}

interface BackendAccountInfo {
  email: string
  name: string
  avatar_url?: string
  created_at: string
  last_login_at?: string
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get current settings
 */
export async function getSettings(): Promise<UserSettings | null> {
  try {
    const settings = await get<BackendSettings>('/settings')
    return {
      notificationEmail: settings.notification_email,
      notificationPush: settings.notification_push,
      defaultConfidenceThreshold: settings.default_confidence_threshold,
      language: settings.language || 'en',
      timezone: settings.timezone || 'UTC',
    }
  } catch {
    return null
  }
}

/**
 * Update settings
 */
export async function updateSettings(data: Partial<UserSettings>): Promise<UserSettings | null> {
  try {
    const settings = await patch<BackendSettings>('/settings', {
      notification_email: data.notificationEmail,
      notification_push: data.notificationPush,
      default_confidence_threshold: data.defaultConfidenceThreshold,
      language: data.language,
      timezone: data.timezone,
    })
    return {
      notificationEmail: settings.notification_email,
      notificationPush: settings.notification_push,
      defaultConfidenceThreshold: settings.default_confidence_threshold,
      language: settings.language || 'en',
      timezone: settings.timezone || 'UTC',
    }
  } catch {
    return null
  }
}

/**
 * Update profile
 */
export async function updateProfile(data: UpdateProfileRequest): Promise<UserSettings | null> {
  try {
    const settings = await patch<BackendSettings>('/settings/profile', data)
    return {
      notificationEmail: settings.notification_email,
      notificationPush: settings.notification_push,
      defaultConfidenceThreshold: settings.default_confidence_threshold,
      language: settings.language || 'en',
      timezone: settings.timezone || 'UTC',
    }
  } catch {
    return null
  }
}

/**
 * Update AI settings
 */
export async function updateAISettings(data: UpdateAISettingsRequest): Promise<UserSettings | null> {
  try {
    const settings = await patch<BackendSettings>('/settings/ai', {
      default_confidence_threshold: data.defaultConfidenceThreshold,
    })
    return {
      notificationEmail: settings.notification_email,
      notificationPush: settings.notification_push,
      defaultConfidenceThreshold: settings.default_confidence_threshold,
      language: settings.language || 'en',
      timezone: settings.timezone || 'UTC',
    }
  } catch {
    return null
  }
}

/**
 * Update notification settings
 */
export async function updateNotifications(data: UpdateNotificationsRequest): Promise<UserSettings | null> {
  try {
    const settings = await patch<BackendSettings>('/settings/notifications', {
      notification_email: data.notificationEmail,
      notification_push: data.notificationPush,
    })
    return {
      notificationEmail: settings.notification_email,
      notificationPush: settings.notification_push,
      defaultConfidenceThreshold: settings.default_confidence_threshold,
      language: settings.language || 'en',
      timezone: settings.timezone || 'UTC',
    }
  } catch {
    return null
  }
}

/**
 * Get billing info
 */
export async function getBillingInfo(): Promise<BackendBillingInfo | null> {
  try {
    return await get<BackendBillingInfo>('/settings/billing')
  } catch {
    return null
  }
}

/**
 * Get account info
 */
export async function getAccountInfo(): Promise<BackendAccountInfo | null> {
  try {
    return await get<BackendAccountInfo>('/settings/account')
  } catch {
    return null
  }
}

/**
 * Trigger manual sync
 */
export async function triggerSync(): Promise<{ success: boolean }> {
  try {
    await post('/properties/sync')
    return { success: true }
  } catch {
    return { success: false }
  }
}

/**
 * Change password
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean }> {
  try {
    await patch('/settings/password', {
      current_password: currentPassword,
      new_password: newPassword,
    })
    return { success: true }
  } catch {
    return { success: false }
  }
}

/**
 * Get available languages
 */
export function getLanguages() {
  return [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Fran\u00e7ais' },
    { code: 'es', name: 'Espa\u00f1ol' },
    { code: 'de', name: 'Deutsch' },
    { code: 'it', name: 'Italiano' },
  ]
}

/**
 * Get available timezones
 */
export function getTimezones() {
  return [
    'Europe/Paris',
    'Europe/London',
    'Europe/Berlin',
    'Europe/Rome',
    'Europe/Madrid',
    'America/New_York',
    'America/Los_Angeles',
  ]
}

// =============================================================================
// Service Object Export
// =============================================================================

export const settingsService = {
  get: getSettings,
  update: updateSettings,
  updateProfile,
  updateAISettings,
  updateNotifications,
  getBillingInfo,
  getAccountInfo,
  triggerSync,
  changePassword,
  getLanguages,
  getTimezones,
}
