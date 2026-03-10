export interface AnalyticsOverview {
  totalQuestions: number
  questionsChange: number
  aiResponseRate: number
  aiResponseRateChange: number
  avgConfidence: number
  avgConfidenceChange: number
  escalationRate: number
  escalationRateChange: number
  avgResponseTime: number // in seconds
  responseTimeChange: number
  activeProperties: number
}

export interface DailyMetric {
  date: string
  questions: number
  aiAnswered: number
  escalated: number
}

export interface TopQuestion {
  question: string
  count: number
  category: string
  lastAsked: string
}

export interface PropertyPerformance {
  propertyId: string
  propertyName: string
  questions: number
  aiRate: number
  avgConfidence: number
}

export interface CategoryBreakdown {
  category: string
  count: number
  percentage: number
}

export interface AnalyticsData {
  overview: AnalyticsOverview
  dailyMetrics: DailyMetric[]
  topQuestions: TopQuestion[]
  propertyPerformance: PropertyPerformance[]
  categoryBreakdown: CategoryBreakdown[]
}
