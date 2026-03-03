import type { Message, GuestContext, ChatResponse } from '@/types'

// Mock guest sessions with access codes
const mockSessions: Record<string, GuestContext> = {
  'ABC123': {
    session: {
      id: 'session_1',
      status: 'active',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    },
    property: {
      id: 'prop_1',
      name: 'Cozy Paris Apartment',
      displayName: 'Le Petit Nid',
      photoUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
      addressCity: 'Paris',
      addressCountry: 'France',
      checkInTime: '15:00',
      checkOutTime: '11:00',
    },
    guestName: 'John Smith',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  },
  'XYZ789': {
    session: {
      id: 'session_2',
      status: 'active',
      expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    },
    property: {
      id: 'prop_3',
      name: 'Alpine Chalet',
      displayName: 'Mountain Retreat',
      photoUrl: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=800',
      addressCity: 'Chamonix',
      addressCountry: 'France',
      checkInTime: '16:00',
      checkOutTime: '10:00',
    },
    guestName: 'Marie Dupont',
    checkInDate: new Date().toISOString().split('T')[0],
    checkOutDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  },
}

// Mock messages per session
const mockMessages: Record<string, Message[]> = {
  'session_1': [
    {
      id: 'msg_1',
      guestSessionId: 'session_1',
      sender: 'system',
      content: 'Welcome to Le Petit Nid! I\'m your AI assistant. Feel free to ask me anything about the property.',
      confidence: null,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
  ],
  'session_2': [
    {
      id: 'msg_10',
      guestSessionId: 'session_2',
      sender: 'system',
      content: 'Welcome to Mountain Retreat! I\'m here to help you with any questions about the chalet.',
      confidence: null,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    },
  ],
}

// Mock knowledge base for responses
const knowledgeResponses: Record<string, { answer: string; confidence: number }> = {
  wifi: {
    answer: 'The WiFi network is "LeNid_Guest" and the password is "Paris2026!". You can find this information on the welcome card on the kitchen counter.',
    confidence: 95,
  },
  password: {
    answer: 'The WiFi network is "LeNid_Guest" and the password is "Paris2026!". You can find this information on the welcome card on the kitchen counter.',
    confidence: 95,
  },
  internet: {
    answer: 'The WiFi network is "LeNid_Guest" and the password is "Paris2026!". You can find this information on the welcome card on the kitchen counter.',
    confidence: 95,
  },
  'check-in': {
    answer: 'Check-in is at 3:00 PM (15:00). There is a keypad at the building entrance (code: 1234) and another at the apartment door. Your personal door code was sent to your email 24 hours before arrival.',
    confidence: 90,
  },
  'check in': {
    answer: 'Check-in is at 3:00 PM (15:00). There is a keypad at the building entrance (code: 1234) and another at the apartment door. Your personal door code was sent to your email 24 hours before arrival.',
    confidence: 90,
  },
  'check-out': {
    answer: 'Check-out is at 11:00 AM. Please leave the keys on the kitchen table, take out the trash, and ensure all windows are closed. Late check-out until 1:00 PM may be available for an additional fee - just ask!',
    confidence: 90,
  },
  'check out': {
    answer: 'Check-out is at 11:00 AM. Please leave the keys on the kitchen table, take out the trash, and ensure all windows are closed. Late check-out until 1:00 PM may be available for an additional fee - just ask!',
    confidence: 90,
  },
  grocery: {
    answer: 'The nearest grocery store is Carrefour City, about a 3-minute walk. Turn right out of the building, then right again on Rue de Rivoli. It\'s open 8am-10pm daily.',
    confidence: 88,
  },
  supermarket: {
    answer: 'The nearest grocery store is Carrefour City, about a 3-minute walk. Turn right out of the building, then right again on Rue de Rivoli. It\'s open 8am-10pm daily.',
    confidence: 88,
  },
  washing: {
    answer: 'The washing machine is in the bathroom. Put your clothes in, add detergent to the top drawer (there\'s some under the sink), select the program (we recommend "Mixed" for most items), and press Start. A typical cycle takes about 1 hour.',
    confidence: 85,
  },
  laundry: {
    answer: 'The washing machine is in the bathroom. Put your clothes in, add detergent to the top drawer (there\'s some under the sink), select the program (we recommend "Mixed" for most items), and press Start. A typical cycle takes about 1 hour.',
    confidence: 85,
  },
  parking: {
    answer: 'Street parking is available but can be tricky in the Marais area. The nearest parking garage is "Parking Lobau" at 4 Rue Lobau, about a 5-minute walk. It costs around €30/day.',
    confidence: 82,
  },
}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

let messageIdCounter = 100

function generateAIResponse(question: string): { answer: string; confidence: number } {
  const questionLower = question.toLowerCase()

  // Check for greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)/i.test(questionLower)) {
    return {
      answer: 'Hello! Welcome to your stay. How can I help you today? Feel free to ask about WiFi, check-in/check-out, nearby amenities, or anything else about the property.',
      confidence: 100,
    }
  }

  // Check for thanks
  if (/thank|thanks|appreciate/i.test(questionLower)) {
    return {
      answer: 'You\'re welcome! Let me know if you need anything else during your stay.',
      confidence: 100,
    }
  }

  // Search for keyword matches
  for (const [keyword, response] of Object.entries(knowledgeResponses)) {
    if (questionLower.includes(keyword)) {
      return response
    }
  }

  // Default fallback
  return {
    answer: 'I don\'t have specific information about that in my knowledge base, but I\'m happy to help! Could you provide more details about what you\'re looking for? If it\'s urgent, I can connect you with your host.',
    confidence: 50,
  }
}

export const mockChatService = {
  async getContext(accessCode: string): Promise<GuestContext> {
    await delay(300)
    const context = mockSessions[accessCode]
    if (!context) {
      throw new Error('Invalid access code')
    }
    return context
  },

  async getMessages(accessCode: string): Promise<Message[]> {
    await delay(200)
    const context = mockSessions[accessCode]
    if (!context) {
      throw new Error('Invalid access code')
    }
    return mockMessages[context.session.id] || []
  },

  async sendMessage(accessCode: string, content: string): Promise<ChatResponse> {
    await delay(500) // Simulate thinking time

    const context = mockSessions[accessCode]
    if (!context) {
      throw new Error('Invalid access code')
    }

    const sessionId = context.session.id
    const now = new Date().toISOString()

    // Create user message
    const userMessage: Message = {
      id: `msg_${++messageIdCounter}`,
      guestSessionId: sessionId,
      sender: 'guest',
      content,
      confidence: null,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: now,
    }

    // Add to mock messages
    if (!mockMessages[sessionId]) {
      mockMessages[sessionId] = []
    }
    mockMessages[sessionId].push(userMessage)

    // Generate AI response
    await delay(800) // Simulate AI thinking
    const { answer, confidence } = generateAIResponse(content)

    const aiMessage: Message = {
      id: `msg_${++messageIdCounter}`,
      guestSessionId: sessionId,
      sender: 'ai',
      content: answer,
      confidence,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: new Date().toISOString(),
    }

    mockMessages[sessionId].push(aiMessage)

    return {
      userMessage,
      aiMessage,
    }
  },
}
