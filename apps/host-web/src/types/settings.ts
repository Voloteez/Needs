import type { AITone } from './property'

export type ConfidenceThreshold = 70 | 80 | 90

export type { AITone }

export interface NotificationSettings {
  emailNewEscalation: boolean
  emailDailySummary: boolean
  emailWeeklyReport: boolean
  escalationUrgencyThreshold: 'all' | 'high' | 'critical'
}

export interface AISettings {
  defaultTone: AITone
  confidenceThreshold: ConfidenceThreshold
  alwaysEscalate: {
    refunds: boolean
    complaints: boolean
    earlyCheckIn: boolean
    lateCheckOut: boolean
    emergencies: boolean
  }
}

export interface HostSettings {
  // Profile
  name: string
  email: string
  avatarUrl?: string
  language: string
  timezone: string

  // AI
  aiSettings: AISettings

  // Notifications
  notifications: NotificationSettings

  // Integration status
  hospitableConnected: boolean
  hospitableConnectedAt?: string
  hospitableUserId?: string
}

export interface UpdateProfileRequest {
  name?: string
  avatarUrl?: string
  language?: string
  timezone?: string
}

export interface UpdateAISettingsRequest {
  defaultTone?: AITone
  confidenceThreshold?: ConfidenceThreshold
  alwaysEscalate?: Partial<AISettings['alwaysEscalate']>
}

export interface UpdateNotificationsRequest {
  emailNewEscalation?: boolean
  emailDailySummary?: boolean
  emailWeeklyReport?: boolean
  escalationUrgencyThreshold?: NotificationSettings['escalationUrgencyThreshold']
}
