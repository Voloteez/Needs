export type KnowledgeCategory = 'critical' | 'amenity' | 'local' | 'house_rules' | 'other'

export type KnowledgeSource = 'ai_generated' | 'host_added' | 'escalation'

export interface KnowledgeItem {
  id: string
  propertyId: string
  question: string
  answer: string | null
  category: KnowledgeCategory
  isRequired: boolean
  source: KnowledgeSource
  media: KnowledgeMedia[]
  timesUsed: number
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface KnowledgeMedia {
  type: 'image' | 'video' | 'document'
  url: string
  caption?: string
}

export interface KnowledgeGap {
  id: string
  propertyId: string
  guestSessionId: string | null
  question: string
  attempts: number
  resolved: boolean
  resolvedKnowledgeItemId: string | null
  resolvedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface KnowledgeSummary {
  totalItems: number
  answeredItems: number
  unansweredItems: number
  byCategory: Record<string, number>
  requiredTotal: number
  requiredAnswered: number
  canActivate: boolean
  openGaps: number
  mostAskedGaps: KnowledgeGap[]
}

export interface KnowledgeItemCreate {
  question: string
  answer?: string
  category: KnowledgeCategory
  isRequired?: boolean
  source?: KnowledgeSource
  media?: KnowledgeMedia[]
}

export interface KnowledgeItemUpdate {
  question?: string
  answer?: string
  category?: KnowledgeCategory
  media?: KnowledgeMedia[]
}

export interface PropertyStats {
  totalKnowledgeItems: number
  answeredItems: number
  requiredItems: number
  requiredAnswered: number
  completenessPercent: number
  canActivate: boolean
  openGaps: number
}
