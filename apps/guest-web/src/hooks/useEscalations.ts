import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { escalationService } from '@/services'
import type { Escalation, EscalationStatus, ResolveEscalationData } from '@/types'

// Query keys for cache management
export const escalationKeys = {
  all: ['escalations'] as const,
  lists: () => [...escalationKeys.all, 'list'] as const,
  list: (status?: EscalationStatus) => [...escalationKeys.lists(), status] as const,
  details: () => [...escalationKeys.all, 'detail'] as const,
  detail: (id: string) => [...escalationKeys.details(), id] as const,
  stats: () => [...escalationKeys.all, 'stats'] as const,
}

/**
 * Hook to fetch list of escalations
 */
export function useEscalations(status?: EscalationStatus) {
  return useQuery({
    queryKey: escalationKeys.list(status),
    queryFn: () => escalationService.getEscalations(status),
    staleTime: 1000 * 30, // 30 seconds - refresh frequently for escalations
  })
}

/**
 * Hook to fetch a single escalation
 */
export function useEscalation(id: string) {
  return useQuery({
    queryKey: escalationKeys.detail(id),
    queryFn: () => escalationService.getEscalation(id),
    enabled: !!id,
  })
}

/**
 * Hook to fetch escalation statistics
 */
export function useEscalationStats() {
  return useQuery({
    queryKey: escalationKeys.stats(),
    queryFn: () => escalationService.getStats(),
    staleTime: 1000 * 30,
  })
}

/**
 * Hook to resolve an escalation
 */
export function useResolveEscalation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ResolveEscalationData }) =>
      escalationService.resolveEscalation(id, data),
    onSuccess: (updatedEscalation) => {
      // Update the specific escalation in cache
      queryClient.setQueryData<Escalation>(
        escalationKeys.detail(updatedEscalation.id),
        updatedEscalation
      )

      // Update all list queries
      queryClient.setQueriesData<Escalation[]>(
        { queryKey: escalationKeys.lists() },
        (old) =>
          old?.map((e) => (e.id === updatedEscalation.id ? updatedEscalation : e))
      )

      // Invalidate stats since counts changed
      queryClient.invalidateQueries({ queryKey: escalationKeys.stats() })
    },
  })
}

/**
 * Hook to get pending escalation count (for sidebar badge)
 */
export function usePendingEscalationCount() {
  const { data: stats } = useEscalationStats()
  return stats?.pending ?? 0
}
