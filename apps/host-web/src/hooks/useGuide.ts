/**
 * Digital Guide Hook
 *
 * Provides access to the digital guide data for a property.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getGuideByAccessCode, getGuideByPropertyId, updateGuide } from '@/api/digitalGuides'
import type { DigitalGuide } from '@/types/guide'

/**
 * Get guide by guest access code
 */
export function useGuestGuide(accessCode: string) {
  return useQuery({
    queryKey: ['guide', 'guest', accessCode],
    queryFn: () => getGuideByAccessCode(accessCode),
    enabled: !!accessCode,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Get guide by property ID (for host editing)
 */
export function useHostGuide(propertyId: string) {
  return useQuery({
    queryKey: ['guide', 'host', propertyId],
    queryFn: () => getGuideByPropertyId(propertyId),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Update guide mutation (for host editing)
 */
export function useUpdateGuide() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ propertyId, updates }: { propertyId: string; updates: Partial<DigitalGuide> }) =>
      updateGuide(propertyId, updates),
    onSuccess: () => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['guide'] })
    },
  })
}
