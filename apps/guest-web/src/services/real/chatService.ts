import type { Message, GuestContext, ChatResponse } from '@/types/chat'

export const realChatService = {
  async getContext(accessCode: string): Promise<GuestContext> {
    // Build context from the guide data
    const res = await fetch(`/v1/guest/guide/${accessCode}`)
    if (!res.ok) throw new Error('Invalid access code')
    const data = await res.json()
    const guide = data.guide

    return {
      session: {
        id: `session-${accessCode}`,
        status: 'active',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      },
      property: {
        id: data.propertyId,
        name: guide.propertyName || 'Property',
        displayName: guide.propertyName || null,
        photoUrl: guide.propertyPhotoUrl || null,
        addressCity: guide.checkIn?.address?.city || null,
        addressCountry: guide.checkIn?.address?.country || 'France',
        checkInTime: guide.checkIn?.time || null,
        checkOutTime: guide.checkOut?.time || null,
      },
      guestName: 'Guest',
      checkInDate: new Date().toISOString().split('T')[0],
      checkOutDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    }
  },

  async getMessages(_accessCode: string): Promise<Message[]> {
    // Messages are managed client-side via React Query cache
    return []
  },

  async sendMessage(accessCode: string, content: string): Promise<ChatResponse> {
    const storageKey = `chat-conversation-${accessCode}`
    const conversationId = sessionStorage.getItem(storageKey)

    const res = await fetch(`/v1/guest/chat/${accessCode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: content,
        conversationId,
      }),
    })

    if (!res.ok) throw new Error('Failed to send message')
    const data = await res.json()

    // Store conversation ID for subsequent messages
    if (data.conversationId) {
      sessionStorage.setItem(storageKey, data.conversationId)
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
      confidence: null,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: new Date().toISOString(),
    }

    return { userMessage, aiMessage }
  },
}
