import type {
  AnalyticsData,
  AnalyticsOverview,
  DailyMetric,
  TopQuestion,
  PropertyPerformance,
  CategoryBreakdown,
} from '@/types'

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Generate last 30 days of data
function generateDailyMetrics(): DailyMetric[] {
  const metrics: DailyMetric[] = []
  const today = new Date()

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)

    // Simulate realistic patterns (weekends have fewer questions)
    const dayOfWeek = date.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const baseQuestions = isWeekend ? 8 : 15

    const questions = baseQuestions + Math.floor(Math.random() * 10)
    const aiAnswered = Math.floor(questions * (0.85 + Math.random() * 0.1))
    const escalated = questions - aiAnswered

    metrics.push({
      date: date.toISOString().split('T')[0],
      questions,
      aiAnswered,
      escalated,
    })
  }

  return metrics
}

const mockTopQuestions: TopQuestion[] = [
  {
    question: 'What is the WiFi password?',
    count: 47,
    category: 'amenity',
    lastAsked: '2026-01-31T10:30:00Z',
  },
  {
    question: 'What time is check-out?',
    count: 38,
    category: 'house_rules',
    lastAsked: '2026-01-31T09:15:00Z',
  },
  {
    question: 'Where is the nearest grocery store?',
    count: 31,
    category: 'local',
    lastAsked: '2026-01-30T18:45:00Z',
  },
  {
    question: 'How do I use the coffee machine?',
    count: 28,
    category: 'amenity',
    lastAsked: '2026-01-30T07:20:00Z',
  },
  {
    question: 'Is parking included?',
    count: 24,
    category: 'amenity',
    lastAsked: '2026-01-31T14:00:00Z',
  },
  {
    question: 'Can we have early check-in?',
    count: 22,
    category: 'house_rules',
    lastAsked: '2026-01-29T11:30:00Z',
  },
  {
    question: 'What restaurants do you recommend?',
    count: 19,
    category: 'local',
    lastAsked: '2026-01-30T19:00:00Z',
  },
  {
    question: 'How does the heating work?',
    count: 17,
    category: 'amenity',
    lastAsked: '2026-01-31T08:00:00Z',
  },
]

const mockPropertyPerformance: PropertyPerformance[] = [
  {
    propertyId: '1',
    propertyName: 'Seaside Villa',
    questions: 156,
    aiRate: 94,
    avgConfidence: 87,
  },
  {
    propertyId: '2',
    propertyName: 'Mountain Chalet',
    questions: 124,
    aiRate: 91,
    avgConfidence: 84,
  },
  {
    propertyId: '3',
    propertyName: 'City Apartment',
    questions: 98,
    aiRate: 96,
    avgConfidence: 91,
  },
  {
    propertyId: '4',
    propertyName: 'Country Cottage',
    questions: 67,
    aiRate: 88,
    avgConfidence: 79,
  },
]

const mockCategoryBreakdown: CategoryBreakdown[] = [
  { category: 'Amenities', count: 142, percentage: 38 },
  { category: 'House Rules', count: 89, percentage: 24 },
  { category: 'Local Tips', count: 78, percentage: 21 },
  { category: 'Check-in/out', count: 45, percentage: 12 },
  { category: 'Other', count: 19, percentage: 5 },
]

const mockOverview: AnalyticsOverview = {
  totalQuestions: 373,
  questionsChange: 12,
  aiResponseRate: 94,
  aiResponseRateChange: 3,
  avgConfidence: 86,
  avgConfidenceChange: 2,
  escalationRate: 6,
  escalationRateChange: -2,
  avgResponseTime: 1.2,
  responseTimeChange: -15,
  activeProperties: 4,
}

export const mockAnalyticsService = {
  /**
   * Get full analytics data
   */
  async getAnalytics(): Promise<AnalyticsData> {
    await delay(600)

    return {
      overview: mockOverview,
      dailyMetrics: generateDailyMetrics(),
      topQuestions: mockTopQuestions,
      propertyPerformance: mockPropertyPerformance,
      categoryBreakdown: mockCategoryBreakdown,
    }
  },

  /**
   * Get overview stats only
   */
  async getOverview(): Promise<AnalyticsOverview> {
    await delay(300)
    return mockOverview
  },

  /**
   * Get daily metrics for a date range
   */
  async getDailyMetrics(days: number = 30): Promise<DailyMetric[]> {
    await delay(400)
    return generateDailyMetrics().slice(-days)
  },

  /**
   * Get top questions
   */
  async getTopQuestions(limit: number = 10): Promise<TopQuestion[]> {
    await delay(300)
    return mockTopQuestions.slice(0, limit)
  },

  /**
   * Get property performance
   */
  async getPropertyPerformance(): Promise<PropertyPerformance[]> {
    await delay(300)
    return mockPropertyPerformance
  },
}
