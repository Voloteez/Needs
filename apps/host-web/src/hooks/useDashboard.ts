import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { dashboardService } from '@/api'

export function useDashboard() {
  const queryClient = useQueryClient()

  const statsQuery = useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardService.getStats(),
    staleTime: 1000 * 60, // 1 minute
  })

  const propertiesQuery = useQuery({
    queryKey: ['dashboard', 'properties'],
    queryFn: () => dashboardService.getProperties(),
    staleTime: 1000 * 60, // 1 minute
  })

  const escalationsQuery = useQuery({
    queryKey: ['dashboard', 'escalations'],
    queryFn: () => dashboardService.getPendingEscalations(),
    staleTime: 1000 * 30, // 30 seconds
  })

  const resolvedEscalationsQuery = useQuery({
    queryKey: ['dashboard', 'resolvedEscalations'],
    queryFn: () => dashboardService.getResolvedEscalations(),
    staleTime: 1000 * 30, // 30 seconds
  })

  const togglePropertyMutation = useMutation({
    mutationFn: ({ propertyId, enabled }: { propertyId: string; enabled: boolean }) =>
      dashboardService.toggleProperty(propertyId, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  return {
    stats: statsQuery.data,
    isLoadingStats: statsQuery.isLoading,
    statsError: statsQuery.error,

    properties: propertiesQuery.data,
    isLoadingProperties: propertiesQuery.isLoading,
    propertiesError: propertiesQuery.error,

    escalations: escalationsQuery.data,
    isLoadingEscalations: escalationsQuery.isLoading,
    escalationsError: escalationsQuery.error,

    resolvedEscalations: resolvedEscalationsQuery.data,
    isLoadingResolvedEscalations: resolvedEscalationsQuery.isLoading,


    toggleProperty: (propertyId: string, enabled: boolean) =>
      togglePropertyMutation.mutate({ propertyId, enabled }),
    isTogglingProperty: togglePropertyMutation.isPending,

    isLoading:
      statsQuery.isLoading ||
      propertiesQuery.isLoading ||
      escalationsQuery.isLoading ||
      resolvedEscalationsQuery.isLoading,
  }
}
