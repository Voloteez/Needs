import type {
  HostSettings,
  UpdateProfileRequest,
  UpdateAISettingsRequest,
  UpdateNotificationsRequest,
} from '@/types/settings'
import { mockHost } from './mockData'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// In-memory settings store (would be persisted in real app)
let mockSettings: HostSettings = {
  // Profile from mockHost
  name: mockHost.name,
  email: mockHost.email,
  avatarUrl: mockHost.avatarUrl,
  language: mockHost.language,
  timezone: mockHost.timezone,

  // AI Settings
  aiSettings: {
    defaultTone: 'friendly',
    confidenceThreshold: 80,
    alwaysEscalate: {
      refunds: true,
      complaints: true,
      earlyCheckIn: false,
      lateCheckOut: false,
      emergencies: true,
    },
  },

  // Notifications
  notifications: {
    emailNewEscalation: true,
    emailDailySummary: false,
    emailWeeklyReport: true,
    escalationUrgencyThreshold: 'high',
  },

  // Integration
  hospitableConnected: true,
  hospitableConnectedAt: new Date().toISOString(),
  hospitableUserId: mockHost.hospitableUserId,
}

export const mockSettingsService = {
  /**
   * Get all settings for the current host
   */
  async getSettings(): Promise<HostSettings> {
    await delay(400)
    return { ...mockSettings }
  },

  /**
   * Update profile settings
   */
  async updateProfile(data: UpdateProfileRequest): Promise<HostSettings> {
    await delay(300)

    mockSettings = {
      ...mockSettings,
      ...data,
    }

    return { ...mockSettings }
  },

  /**
   * Update AI settings
   */
  async updateAISettings(data: UpdateAISettingsRequest): Promise<HostSettings> {
    await delay(300)

    mockSettings = {
      ...mockSettings,
      aiSettings: {
        ...mockSettings.aiSettings,
        ...data,
        alwaysEscalate: {
          ...mockSettings.aiSettings.alwaysEscalate,
          ...(data.alwaysEscalate || {}),
        },
      },
    }

    return { ...mockSettings }
  },

  /**
   * Update notification settings
   */
  async updateNotifications(data: UpdateNotificationsRequest): Promise<HostSettings> {
    await delay(300)

    mockSettings = {
      ...mockSettings,
      notifications: {
        ...mockSettings.notifications,
        ...data,
      },
    }

    return { ...mockSettings }
  },

  /**
   * Get available languages
   */
  async getLanguages(): Promise<{ code: string; name: string }[]> {
    await delay(100)
    return [
      { code: 'en', name: 'English' },
      { code: 'fr', name: 'Français' },
      { code: 'es', name: 'Español' },
      { code: 'de', name: 'Deutsch' },
      { code: 'it', name: 'Italiano' },
      { code: 'pt', name: 'Português' },
    ]
  },

  /**
   * Get available timezones
   */
  async getTimezones(): Promise<{ value: string; label: string }[]> {
    await delay(100)
    return [
      { value: 'Europe/Paris', label: 'Paris (GMT+1)' },
      { value: 'Europe/London', label: 'London (GMT+0)' },
      { value: 'Europe/Berlin', label: 'Berlin (GMT+1)' },
      { value: 'Europe/Madrid', label: 'Madrid (GMT+1)' },
      { value: 'Europe/Rome', label: 'Rome (GMT+1)' },
      { value: 'Europe/Amsterdam', label: 'Amsterdam (GMT+1)' },
      { value: 'Europe/Brussels', label: 'Brussels (GMT+1)' },
      { value: 'Europe/Lisbon', label: 'Lisbon (GMT+0)' },
      { value: 'America/New_York', label: 'New York (GMT-5)' },
      { value: 'America/Los_Angeles', label: 'Los Angeles (GMT-8)' },
    ]
  },

  /**
   * Trigger Hospitable sync
   */
  async triggerSync(): Promise<{ success: boolean; propertiesSynced: number }> {
    await delay(1500)
    return {
      success: true,
      propertiesSynced: 3,
    }
  },

  /**
   * Request account deletion (sends confirmation email)
   */
  async requestAccountDeletion(): Promise<{ success: boolean }> {
    await delay(500)
    console.log('[Mock] Account deletion requested - confirmation email sent')
    return { success: true }
  },

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    await delay(400)

    if (currentPassword !== 'password123') {
      return { success: false, error: 'Current password is incorrect' }
    }

    if (newPassword.length < 8) {
      return { success: false, error: 'New password must be at least 8 characters' }
    }

    console.log('[Mock] Password changed successfully')
    return { success: true }
  },
}
