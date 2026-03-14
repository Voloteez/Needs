/**
 * Conversations API
 *
 * Endpoints per 04-architecture.md:
 * - GET /v1/conversations - List conversations
 * - GET /v1/conversations/{id} - Get conversation with messages
 * - POST /v1/conversations/{id}/messages - Host sends reply
 * - POST /v1/conversations/{id}/read - Mark as read
 */

import { get, post } from './client'

// =============================================================================
// Types
// =============================================================================

export interface Message {
  id: string
  role: 'guest' | 'ai' | 'host' | 'system'
  content: string
  confidence: number | null
  createdAt: string
}

export interface ConversationSummary {
  id: string
  guestName: string
  propertyName: string
  lastMessage: string
  lastMessageAt: string
  unreadCount: number
  hasEscalation: boolean
  status: 'active' | 'escalated' | 'closed'
}

export interface ConversationDetail {
  guest: {
    name: string
    phone: string
    checkIn: string
    checkOut: string
  }
  property: {
    id: string
    name: string
  }
  messages: Message[]
  escalation: {
    id: string
    status: string
    triggerMessage: string
    createdAt: string
  } | null
}

export interface SendMessageResponse {
  messageId: string
  escalationResolved: boolean
  knowledgeItemCreated: boolean
}

// =============================================================================
// Backend Response Types
// =============================================================================

interface BackendMessage {
  id: string
  role: 'guest' | 'ai' | 'host' | 'system'
  content: string
  confidence: number | null
  created_at: string
}

interface BackendConversationSummary {
  id: string
  guest_name: string
  property_name: string
  last_message: string
  last_message_at: string
  unread_count: number
  has_escalation: boolean
  status: 'active' | 'escalated' | 'closed'
}

interface BackendConversationDetail {
  guest: {
    name: string
    phone: string
    check_in: string
    check_out: string
  }
  property: {
    id: string
    name: string
  }
  messages: BackendMessage[]
  escalation: {
    id: string
    status: string
    trigger_message: string
    created_at: string
  } | null
}

interface BackendSendMessageResponse {
  message_id: string
  escalation_resolved: boolean
  knowledge_item_created: boolean
}

// =============================================================================
// Type Mappers
// =============================================================================

function mapMessage(msg: BackendMessage): Message {
  return {
    id: msg.id,
    role: msg.role,
    content: msg.content,
    confidence: msg.confidence,
    createdAt: msg.created_at,
  }
}

function mapConversationSummary(conv: BackendConversationSummary): ConversationSummary {
  return {
    id: conv.id,
    guestName: conv.guest_name,
    propertyName: conv.property_name,
    lastMessage: conv.last_message,
    lastMessageAt: conv.last_message_at,
    unreadCount: conv.unread_count,
    hasEscalation: conv.has_escalation,
    status: conv.status,
  }
}

function mapConversationDetail(conv: BackendConversationDetail): ConversationDetail {
  return {
    guest: {
      name: conv.guest.name,
      phone: conv.guest.phone,
      checkIn: conv.guest.check_in,
      checkOut: conv.guest.check_out,
    },
    property: conv.property,
    messages: conv.messages.map(mapMessage),
    escalation: conv.escalation
      ? {
          id: conv.escalation.id,
          status: conv.escalation.status,
          triggerMessage: conv.escalation.trigger_message,
          createdAt: conv.escalation.created_at,
        }
      : null,
  }
}

// =============================================================================
// API Functions
// =============================================================================

/**
 * List conversations
 */
export async function listConversations(params?: {
  propertyId?: string
  status?: 'active' | 'escalated' | 'closed'
}): Promise<ConversationSummary[]> {
  const conversations = await get<BackendConversationSummary[]>('/conversations', {
    property_id: params?.propertyId,
    status: params?.status,
  })
  return conversations.map(mapConversationSummary)
}

/**
 * Get conversation with messages
 */
export async function getConversation(id: string): Promise<ConversationDetail> {
  const conversation = await get<BackendConversationDetail>(`/conversations/${id}`)
  return mapConversationDetail(conversation)
}

/**
 * Send a message as host
 */
export async function sendMessage(
  conversationId: string,
  data: {
    message: string
    resolveEscalation?: boolean
    saveToKnowledge?: boolean
  }
): Promise<SendMessageResponse> {
  const response = await post<BackendSendMessageResponse>(`/conversations/${conversationId}/messages`, {
    message: data.message,
    resolve_escalation: data.resolveEscalation,
    save_to_knowledge: data.saveToKnowledge,
  })
  return {
    messageId: response.message_id,
    escalationResolved: response.escalation_resolved,
    knowledgeItemCreated: response.knowledge_item_created,
  }
}

/**
 * Mark conversation as read
 */
export async function markAsRead(conversationId: string): Promise<void> {
  await post(`/conversations/${conversationId}/read`)
}

// =============================================================================
// Service Object Export
// =============================================================================

export const conversationService = {
  list: listConversations,
  get: getConversation,
  sendMessage,
  markAsRead,
}
