import { useQuery } from '@tanstack/react-query'
import { mockAnalyticsService } from '@/services/mock/analyticsService'

export function useAnalytics() {
  const {
    data: analytics,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => mockAnalyticsService.getAnalytics(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  return {
    analytics,
    overview: analytics?.overview,
    dailyMetrics: analytics?.dailyMetrics,
    topQuestions: analytics?.topQuestions,
    propertyPerformance: analytics?.propertyPerformance,
    categoryBreakdown: analytics?.categoryBreakdown,
    isLoading,
    error,
    refetch,
  }
}
