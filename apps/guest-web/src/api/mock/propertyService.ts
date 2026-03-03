import type { Property, PropertyStats, KnowledgeItem, KnowledgeGap, KnowledgeSummary } from '@/types'

// Mock properties data
const mockProperties: Property[] = [
  {
    id: 'prop_1',
    hostId: 'host_1',
    hospitablePropertyId: 'hosp_prop_1',
    name: 'Cozy Paris Apartment',
    displayName: 'Le Petit Nid',
    description: 'A beautiful apartment in the heart of Paris, near the Marais district.',
    propertyType: 'apartment',
    addressStreet: '15 Rue du Temple',
    addressCity: 'Paris',
    addressState: 'Ile-de-France',
    addressCountry: 'France',
    addressPostalCode: '75004',
    latitude: 48.8566,
    longitude: 2.3522,
    bedrooms: 2,
    bathrooms: 1,
    maxGuests: 4,
    amenities: ['wifi', 'kitchen', 'washer', 'air_conditioning', 'heating'],
    houseRules: 'No smoking. No parties. Quiet hours after 10pm.',
    photoUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400',
    photos: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800',
    ],
    checkInTime: '15:00',
    checkOutTime: '11:00',
    checkInInstructions: 'Use the keypad at the front door. Your code will be sent 24h before arrival.',
    checkOutInstructions: 'Leave keys on the table. Take out the trash.',
    guestLinkCode: 'ABC123',
    qrCodeUrl: undefined,
    isSelected: true,
    status: 'activated',
    isEnabled: true,
    aiTone: 'friendly',
    confidenceThreshold: 70,
    alwaysEscalateTopics: ['refund', 'damage'],
    knowledgeCompleteness: 85,
    aiConfidenceAvg: 82,
    totalQuestions: 156,
    lastSyncedAt: '2026-01-29T10:00:00Z',
    syncError: undefined,
    createdAt: '2026-01-15T09:00:00Z',
    updatedAt: '2026-01-29T10:00:00Z',
  },
  {
    id: 'prop_2',
    hostId: 'host_1',
    hospitablePropertyId: 'hosp_prop_2',
    name: 'Sunny Nice Studio',
    displayName: undefined,
    description: 'Bright studio with sea views on the French Riviera.',
    propertyType: 'studio',
    addressStreet: '42 Promenade des Anglais',
    addressCity: 'Nice',
    addressState: 'Provence-Alpes-Cote d\'Azur',
    addressCountry: 'France',
    addressPostalCode: '06000',
    latitude: 43.7102,
    longitude: 7.2620,
    bedrooms: 0,
    bathrooms: 1,
    maxGuests: 2,
    amenities: ['wifi', 'kitchen', 'balcony', 'beach_access'],
    houseRules: 'No smoking. No pets.',
    photoUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400',
    photos: [],
    checkInTime: '14:00',
    checkOutTime: '10:00',
    checkInInstructions: undefined,
    checkOutInstructions: undefined,
    guestLinkCode: undefined,
    qrCodeUrl: undefined,
    isSelected: true,
    status: 'not_activated',
    isEnabled: true,
    aiTone: 'friendly',
    confidenceThreshold: 70,
    alwaysEscalateTopics: [],
    knowledgeCompleteness: 40,
    aiConfidenceAvg: 0,
    totalQuestions: 0,
    lastSyncedAt: '2026-01-28T14:00:00Z',
    syncError: undefined,
    createdAt: '2026-01-20T12:00:00Z',
    updatedAt: '2026-01-28T14:00:00Z',
  },
  {
    id: 'prop_3',
    hostId: 'host_1',
    hospitablePropertyId: 'hosp_prop_3',
    name: 'Alpine Chalet',
    displayName: 'Mountain Retreat',
    description: 'Cozy chalet in the French Alps with stunning mountain views.',
    propertyType: 'chalet',
    addressStreet: '8 Route des Pistes',
    addressCity: 'Chamonix',
    addressState: 'Auvergne-Rhone-Alpes',
    addressCountry: 'France',
    addressPostalCode: '74400',
    latitude: 45.9237,
    longitude: 6.8694,
    bedrooms: 4,
    bathrooms: 2,
    maxGuests: 8,
    amenities: ['wifi', 'fireplace', 'ski_storage', 'parking', 'hot_tub'],
    houseRules: 'Ski boots off at the door. Hot tub closed after 10pm.',
    photoUrl: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=400',
    photos: [],
    checkInTime: '16:00',
    checkOutTime: '10:00',
    checkInInstructions: 'Key is in the lockbox by the front door. Code: 4567',
    checkOutInstructions: 'Turn off the heating and close all windows.',
    guestLinkCode: 'XYZ789',
    qrCodeUrl: undefined,
    isSelected: false,
    status: 'not_activated',
    isEnabled: true,
    aiTone: 'professional',
    confidenceThreshold: 80,
    alwaysEscalateTopics: ['hot_tub', 'fireplace'],
    knowledgeCompleteness: 0,
    aiConfidenceAvg: 0,
    totalQuestions: 0,
    lastSyncedAt: '2026-01-25T09:00:00Z',
    syncError: undefined,
    createdAt: '2026-01-25T09:00:00Z',
    updatedAt: '2026-01-25T09:00:00Z',
  },
]

// Mock knowledge items
const mockKnowledgeItems: Record<string, KnowledgeItem[]> = {
  'prop_1': [
    {
      id: 'ki_1',
      propertyId: 'prop_1',
      question: 'What is the WiFi password?',
      answer: 'The WiFi network is "LeNid_Guest" and the password is "Paris2026!"',
      category: 'critical',
      isRequired: true,
      source: 'host_added',
      media: [],
      timesUsed: 45,
      lastUsedAt: '2026-01-29T08:30:00Z',
      createdAt: '2026-01-15T10:00:00Z',
      updatedAt: '2026-01-15T10:00:00Z',
    },
    {
      id: 'ki_2',
      propertyId: 'prop_1',
      question: 'How do I get into the property?',
      answer: 'There is a keypad at the building entrance (code: 1234) and another at the apartment door. Your personal door code will be sent 24 hours before check-in.',
      category: 'critical',
      isRequired: true,
      source: 'host_added',
      media: [],
      timesUsed: 52,
      lastUsedAt: '2026-01-29T09:15:00Z',
      createdAt: '2026-01-15T10:05:00Z',
      updatedAt: '2026-01-15T10:05:00Z',
    },
    {
      id: 'ki_3',
      propertyId: 'prop_1',
      question: 'What time is check-in?',
      answer: 'Check-in is from 3:00 PM (15:00). Early check-in may be available upon request.',
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 28,
      lastUsedAt: '2026-01-28T14:00:00Z',
      createdAt: '2026-01-15T09:00:00Z',
      updatedAt: '2026-01-15T10:10:00Z',
    },
    {
      id: 'ki_4',
      propertyId: 'prop_1',
      question: 'What time is check-out?',
      answer: 'Check-out is by 11:00 AM. Late check-out until 1:00 PM may be available for an additional fee.',
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 22,
      lastUsedAt: '2026-01-28T10:00:00Z',
      createdAt: '2026-01-15T09:00:00Z',
      updatedAt: '2026-01-15T10:15:00Z',
    },
    {
      id: 'ki_5',
      propertyId: 'prop_1',
      question: 'How do I use the washing machine?',
      answer: 'The washing machine is in the bathroom. Put your clothes in, add detergent to the top drawer, select the program (we recommend "Mixed" for most items), and press Start.',
      category: 'amenity',
      isRequired: false,
      source: 'host_added',
      media: [],
      timesUsed: 12,
      lastUsedAt: '2026-01-27T16:00:00Z',
      createdAt: '2026-01-16T11:00:00Z',
      updatedAt: '2026-01-16T11:00:00Z',
    },
    {
      id: 'ki_6',
      propertyId: 'prop_1',
      question: 'Where is the nearest grocery store?',
      answer: 'The nearest grocery store is Carrefour City, about a 3-minute walk. Turn right out of the building, then right again on Rue de Rivoli. It\'s open 8am-10pm.',
      category: 'local',
      isRequired: false,
      source: 'host_added',
      media: [],
      timesUsed: 18,
      lastUsedAt: '2026-01-29T07:00:00Z',
      createdAt: '2026-01-16T12:00:00Z',
      updatedAt: '2026-01-16T12:00:00Z',
    },
    {
      id: 'ki_7',
      propertyId: 'prop_1',
      question: 'Are pets allowed?',
      answer: null,
      category: 'house_rules',
      isRequired: false,
      source: 'ai_generated',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: '2026-01-15T09:00:00Z',
      updatedAt: '2026-01-15T09:00:00Z',
    },
  ],
  'prop_2': [
    {
      id: 'ki_8',
      propertyId: 'prop_2',
      question: 'What is the WiFi password?',
      answer: null,
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: '2026-01-20T12:00:00Z',
      updatedAt: '2026-01-20T12:00:00Z',
    },
    {
      id: 'ki_9',
      propertyId: 'prop_2',
      question: 'How do I get into the property?',
      answer: null,
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: '2026-01-20T12:00:00Z',
      updatedAt: '2026-01-20T12:00:00Z',
    },
    {
      id: 'ki_10',
      propertyId: 'prop_2',
      question: 'What time is check-in?',
      answer: 'Check-in is at 2:00 PM (14:00).',
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: '2026-01-20T12:00:00Z',
      updatedAt: '2026-01-21T10:00:00Z',
    },
    {
      id: 'ki_11',
      propertyId: 'prop_2',
      question: 'What time is check-out?',
      answer: 'Check-out is by 10:00 AM.',
      category: 'critical',
      isRequired: true,
      source: 'ai_generated',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: '2026-01-20T12:00:00Z',
      updatedAt: '2026-01-21T10:05:00Z',
    },
  ],
}

// Mock knowledge gaps
const mockKnowledgeGaps: Record<string, KnowledgeGap[]> = {
  'prop_1': [
    {
      id: 'gap_1',
      propertyId: 'prop_1',
      guestSessionId: 'session_123',
      question: 'Is there a gym nearby?',
      attempts: 3,
      resolved: false,
      resolvedKnowledgeItemId: null,
      resolvedAt: null,
      createdAt: '2026-01-28T16:00:00Z',
      updatedAt: '2026-01-29T08:00:00Z',
    },
    {
      id: 'gap_2',
      propertyId: 'prop_1',
      guestSessionId: 'session_124',
      question: 'Can I have a late checkout?',
      attempts: 2,
      resolved: false,
      resolvedKnowledgeItemId: null,
      resolvedAt: null,
      createdAt: '2026-01-29T07:00:00Z',
      updatedAt: '2026-01-29T09:00:00Z',
    },
  ],
  'prop_2': [],
}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const mockPropertyService = {
  async getProperties(): Promise<Property[]> {
    await delay(300)
    return mockProperties
  },

  async getProperty(id: string): Promise<Property> {
    await delay(200)
    const property = mockProperties.find(p => p.id === id)
    if (!property) {
      throw new Error('Property not found')
    }
    return property
  },

  async updateProperty(id: string, updates: Partial<Property>): Promise<Property> {
    await delay(300)
    const index = mockProperties.findIndex(p => p.id === id)
    if (index === -1) {
      throw new Error('Property not found')
    }
    mockProperties[index] = { ...mockProperties[index], ...updates, updatedAt: new Date().toISOString() }
    return mockProperties[index]
  },

  async toggleSelection(id: string, isSelected: boolean): Promise<Property> {
    return this.updateProperty(id, { isSelected })
  },

  async toggleEnabled(id: string, isEnabled: boolean): Promise<Property> {
    return this.updateProperty(id, { isEnabled })
  },

  async getPropertyStats(id: string): Promise<PropertyStats> {
    await delay(200)
    const items = mockKnowledgeItems[id] || []
    const gaps = mockKnowledgeGaps[id] || []

    const answered = items.filter(i => i.answer !== null)
    const required = items.filter(i => i.isRequired)
    const requiredAnswered = required.filter(i => i.answer !== null)

    return {
      totalKnowledgeItems: items.length,
      answeredItems: answered.length,
      requiredItems: required.length,
      requiredAnswered: requiredAnswered.length,
      completenessPercent: items.length > 0 ? Math.round((answered.length / items.length) * 100) : 0,
      canActivate: requiredAnswered.length === required.length && required.length > 0,
      openGaps: gaps.filter(g => !g.resolved).length,
    }
  },

  async getKnowledgeItems(propertyId: string): Promise<KnowledgeItem[]> {
    await delay(200)
    return mockKnowledgeItems[propertyId] || []
  },

  async getKnowledgeGaps(propertyId: string): Promise<KnowledgeGap[]> {
    await delay(200)
    return mockKnowledgeGaps[propertyId] || []
  },

  async getKnowledgeSummary(propertyId: string): Promise<KnowledgeSummary> {
    await delay(200)
    const items = mockKnowledgeItems[propertyId] || []
    const gaps = mockKnowledgeGaps[propertyId] || []

    const answered = items.filter(i => i.answer !== null)
    const required = items.filter(i => i.isRequired)
    const requiredAnswered = required.filter(i => i.answer !== null)

    const byCategory: Record<string, number> = {}
    items.forEach(item => {
      byCategory[item.category] = (byCategory[item.category] || 0) + 1
    })

    return {
      totalItems: items.length,
      answeredItems: answered.length,
      unansweredItems: items.length - answered.length,
      byCategory,
      requiredTotal: required.length,
      requiredAnswered: requiredAnswered.length,
      canActivate: requiredAnswered.length === required.length && required.length > 0,
      openGaps: gaps.filter(g => !g.resolved).length,
      mostAskedGaps: gaps.filter(g => !g.resolved).slice(0, 5),
    }
  },

  async createKnowledgeItem(propertyId: string, data: { question: string; answer?: string; category: string }): Promise<KnowledgeItem> {
    await delay(300)
    const newItem: KnowledgeItem = {
      id: `ki_${Date.now()}`,
      propertyId,
      question: data.question,
      answer: data.answer || null,
      category: data.category as KnowledgeItem['category'],
      isRequired: false,
      source: 'host_added',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (!mockKnowledgeItems[propertyId]) {
      mockKnowledgeItems[propertyId] = []
    }
    mockKnowledgeItems[propertyId].push(newItem)

    return newItem
  },

  async updateKnowledgeItem(propertyId: string, itemId: string, data: { answer?: string }): Promise<KnowledgeItem> {
    await delay(300)
    const items = mockKnowledgeItems[propertyId] || []
    const index = items.findIndex(i => i.id === itemId)
    if (index === -1) {
      throw new Error('Knowledge item not found')
    }

    items[index] = {
      ...items[index],
      ...data,
      updatedAt: new Date().toISOString()
    }
    return items[index]
  },

  async deleteKnowledgeItem(propertyId: string, itemId: string): Promise<void> {
    await delay(200)
    const items = mockKnowledgeItems[propertyId] || []
    const index = items.findIndex(i => i.id === itemId)
    if (index !== -1) {
      items.splice(index, 1)
    }
  },

  async resolveKnowledgeGap(propertyId: string, gapId: string, answer: string): Promise<KnowledgeItem> {
    await delay(300)
    const gaps = mockKnowledgeGaps[propertyId] || []
    const gapIndex = gaps.findIndex(g => g.id === gapId)
    if (gapIndex === -1) {
      throw new Error('Knowledge gap not found')
    }

    const gap = gaps[gapIndex]

    // Create new knowledge item
    const newItem: KnowledgeItem = {
      id: `ki_${Date.now()}`,
      propertyId,
      question: gap.question,
      answer,
      category: 'other',
      isRequired: false,
      source: 'escalation',
      media: [],
      timesUsed: 0,
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    if (!mockKnowledgeItems[propertyId]) {
      mockKnowledgeItems[propertyId] = []
    }
    mockKnowledgeItems[propertyId].push(newItem)

    // Mark gap as resolved
    gaps[gapIndex] = {
      ...gap,
      resolved: true,
      resolvedKnowledgeItemId: newItem.id,
      resolvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    return newItem
  },
}
