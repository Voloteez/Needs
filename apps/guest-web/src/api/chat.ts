/**
 * Guest Chat API
 *
 * API calls for guest AI concierge chat.
 * Uses centralized client for consistent error handling.
 */

import { get, post } from './client'
import type { Message, GuestContext, ChatResponse } from '@/types/chat'

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendGuideResponse {
  property_id: string
  guide: {
    property_name: string | null
    property_photo_url: string | null
    check_in?: {
      time: string | null
      address?: {
        city: string | null
        country: string
      }
    }
    check_out?: {
      time: string | null
    }
  }
}

interface BackendChatResponse {
  response: string
  conversation_id: string
  confidence?: number
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * Get guest context from guide data
 */
export async function getContext(accessCode: string): Promise<GuestContext> {
  const data = await get<BackendGuideResponse>(`/guest/guide/${accessCode}`)
  const guide = data.guide

  return {
    session: {
      id: `session-${accessCode}`,
      status: 'active',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    },
    property: {
      id: data.property_id,
      name: guide.property_name || 'Property',
      displayName: guide.property_name || null,
      photoUrl: guide.property_photo_url || null,
      addressCity: guide.check_in?.address?.city || null,
      addressCountry: guide.check_in?.address?.country || 'France',
      checkInTime: guide.check_in?.time || null,
      checkOutTime: guide.check_out?.time || null,
    },
    guestName: 'Guest',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  }
}

/**
 * Get previous messages for a session
 */
export async function getMessages(_accessCode: string): Promise<Message[]> {
  // Messages are managed client-side via React Query cache
  // This could be enhanced to fetch from backend if persistence is added
  return []
}

/**
 * Send a message and get AI response
 */
export async function sendMessage(accessCode: string, content: string): Promise<ChatResponse> {
  const storageKey = `chat-conversation-${accessCode}`
  const conversationId = sessionStorage.getItem(storageKey)

  const data = await post<BackendChatResponse>(`/guest/chat/${accessCode}`, {
    message: content,
    conversation_id: conversationId || undefined,
  })

  // Store conversation ID for subsequent messages
  if (data.conversation_id) {
    sessionStorage.setItem(storageKey, data.conversation_id)
  }

  const now = new Date().toISOString()
  const userMessage: Message = {
    id: `msg-user-${Date.now()}`,
    guestSessionId: `session-${accessCode}`,
    sender: 'guest',
    content,
    confidence: null,
    knowledgeItemIds: [],
    richContent: null,
    createdAt: now,
  }
  const aiMessage: Message = {
    id: `msg-ai-${Date.now()}`,
    guestSessionId: `session-${accessCode}`,
    sender: 'ai',
    content: data.response,
    confidence: data.confidence || null,
    knowledgeItemIds: [],
    richContent: null,
    createdAt: new Date().toISOString(),
  }

  return { userMessage, aiMessage }
}

/**
 * Request escalation to host
 */
export async function requestEscalation(
  accessCode: string,
  message: string
): Promise<{ escalated: boolean }> {
  return post<{ escalated: boolean }>(`/guest/escalate/${accessCode}`, {
    message,
  })
}

// =============================================================================
// Service Object Export
// =============================================================================

export const guestChatService = {
  getContext,
  getMessages,
  sendMessage,
  requestEscalation,
}
