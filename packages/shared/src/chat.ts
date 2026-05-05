export type MessageSender = 'guest' | 'ai' | 'host' | 'system'

export interface Message {
  id: string
  guestSessionId: string
  sender: MessageSender
  content: string
  confidence: number | null
  knowledgeItemIds: string[]
  richContent: Record<string, unknown> | null
  createdAt: string
}

export interface GuestSessionInfo {
  id: string
  status: string
  expiresAt: string
  createdAt: string
}

export interface GuestPropertyInfo {
  id: string
  name: string
  displayName: string | null
  photoUrl: string | null
  addressCity: string | null
  addressCountry: string
  checkInTime: string | null
  checkOutTime: string | null
}

export interface GuestContext {
  session: GuestSessionInfo
  property: GuestPropertyInfo
  guestName: string
  checkInDate: string
  checkOutDate: string
}

export interface ChatResponse {
  userMessage: Message
  aiMessage: Message | null
}
