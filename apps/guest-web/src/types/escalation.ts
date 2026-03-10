export type EscalationReason =
  | 'low_confidence'
  | 'guest_requested'
  | 'complaint'
  | 'emergency'
  | 'unknown_question'

export type EscalationStatus = 'pending' | 'resolved' | 'expired'

export interface Escalation {
  id: string
  propertyId: string
  guestSessionId: string
  reason: EscalationReason
  triggerMessageId?: string
  status: EscalationStatus
  resolvedAt?: string
  resolvedBy?: 'host' | 'system'
  resolutionMessageId?: string
  resolutionNotes?: string
  knowledgeItemCreated: boolean
  createdAt: string
  updatedAt: string

  // Enriched data for display
  propertyName?: string
  guestName?: string
  triggerMessageContent?: string
}

export interface ResolveEscalationData {
  responseToGuest: string
  saveAsKnowledge: boolean
  knowledgeQuestion?: string
}

export interface EscalationStats {
  pending: number
  resolved: number
  expired: number
  total: number
  avgResolutionTimeMinutes?: number
}
