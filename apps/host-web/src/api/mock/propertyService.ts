import type { Property, PropertyStats, KnowledgeItem, KnowledgeGap, KnowledgeSummary } from '@/types'
import { getCurrentHostId, addMockProperty, removeMockProperty } from './mockData'

// Properties start empty — populated at runtime via Airbnb scraper
const mockProperties: Property[] = []

// Knowledge items populated at runtime when properties are created
const mockKnowledgeItems: Record<string, KnowledgeItem[]> = {}

const mockKnowledgeGaps: Record<string, KnowledgeGap[]> = {}

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export const mockPropertyService = {
  async createProperty(data: Partial<Property>): Promise<Property> {
    await delay(500)
    const hostId = getCurrentHostId()
    const id = `prop-${Date.now()}`
    const newProperty: Property = {
      id,
      hostId,
      hospitablePropertyId: '',
      name: data.name || 'New Property',
      displayName: data.displayName,
      description: data.description,
      propertyType: data.propertyType,
      addressStreet: data.addressStreet,
      addressCity: data.addressCity,
      addressState: data.addressState,
      addressCountry: data.addressCountry || 'France',
      addressPostalCode: data.addressPostalCode,
      latitude: data.latitude,
      longitude: data.longitude,
      bedrooms: data.bedrooms,
      bathrooms: data.bathrooms,
      maxGuests: data.maxGuests,
      amenities: data.amenities || [],
      houseRules: data.houseRules,
      photoUrl: data.photoUrl,
      photos: data.photos || [],
      checkInTime: data.checkInTime,
      checkOutTime: data.checkOutTime,
      checkInInstructions: data.checkInInstructions,
      checkOutInstructions: data.checkOutInstructions,
      guestLinkCode: data.guestLinkCode || id.replace('prop-', ''),
      isSelected: true,
      status: 'not_activated',
      isEnabled: false,
      aiTone: data.aiTone || 'friendly',
      confidenceThreshold: data.confidenceThreshold || 80,
      alwaysEscalateTopics: data.alwaysEscalateTopics || [],
      knowledgeCompleteness: 0,
      aiConfidenceAvg: 0,
      totalQuestions: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    mockProperties.push(newProperty)
    addMockProperty(newProperty)
    return newProperty
  },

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

  async deleteProperty(id: string): Promise<void> {
    await delay(300)
    removeMockProperty(id)
    // Also remove guide from localStorage
    try {
      const guides = JSON.parse(localStorage.getItem('needs-guides') || '{}')
      delete guides[id]
      localStorage.setItem('needs-guides', JSON.stringify(guides))
    } catch { /* ignore */ }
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
