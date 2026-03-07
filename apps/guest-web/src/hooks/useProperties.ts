import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { propertyService } from '@/services'
import type { Property, KnowledgeItem, KnowledgeGap } from '@/types'

// Query keys
export const propertyKeys = {
  all: ['properties'] as const,
  lists: () => [...propertyKeys.all, 'list'] as const,
  list: () => [...propertyKeys.lists()] as const,
  details: () => [...propertyKeys.all, 'detail'] as const,
  detail: (id: string) => [...propertyKeys.details(), id] as const,
  stats: (id: string) => [...propertyKeys.detail(id), 'stats'] as const,
  knowledge: (id: string) => [...propertyKeys.detail(id), 'knowledge'] as const,
  gaps: (id: string) => [...propertyKeys.detail(id), 'gaps'] as const,
  summary: (id: string) => [...propertyKeys.detail(id), 'summary'] as const,
}

// Hook for listing all properties
export function useProperties() {
  return useQuery({
    queryKey: propertyKeys.list(),
    queryFn: () => propertyService.getProperties(),
    staleTime: 1000 * 60, // 1 minute
  })
}

// Hook for getting a single property
export function useProperty(id: string) {
  return useQuery({
    queryKey: propertyKeys.detail(id),
    queryFn: () => propertyService.getProperty(id),
    enabled: !!id,
  })
}

// Hook for property stats
export function usePropertyStats(id: string) {
  return useQuery({
    queryKey: propertyKeys.stats(id),
    queryFn: () => propertyService.getPropertyStats(id),
    enabled: !!id,
  })
}

// Hook for knowledge items
export function useKnowledgeItems(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.knowledge(propertyId),
    queryFn: () => propertyService.getKnowledgeItems(propertyId),
    enabled: !!propertyId,
  })
}

// Hook for knowledge gaps
export function useKnowledgeGaps(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.gaps(propertyId),
    queryFn: () => propertyService.getKnowledgeGaps(propertyId),
    enabled: !!propertyId,
  })
}

// Hook for knowledge summary
export function useKnowledgeSummary(propertyId: string) {
  return useQuery({
    queryKey: propertyKeys.summary(propertyId),
    queryFn: () => propertyService.getKnowledgeSummary(propertyId),
    enabled: !!propertyId,
  })
}

// Mutation hooks

export function useTogglePropertySelection() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isSelected }: { id: string; isSelected: boolean }) =>
      propertyService.toggleSelection(id, isSelected),
    onSuccess: (updatedProperty) => {
      // Update the properties list cache
      queryClient.setQueryData<Property[]>(propertyKeys.list(), (old) =>
        old?.map((p) => (p.id === updatedProperty.id ? updatedProperty : p))
      )
      // Update the single property cache
      queryClient.setQueryData(propertyKeys.detail(updatedProperty.id), updatedProperty)
    },
  })
}

export function useTogglePropertyEnabled() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, isEnabled }: { id: string; isEnabled: boolean }) =>
      propertyService.toggleEnabled(id, isEnabled),
    onSuccess: (updatedProperty) => {
      queryClient.setQueryData<Property[]>(propertyKeys.list(), (old) =>
        old?.map((p) => (p.id === updatedProperty.id ? updatedProperty : p))
      )
      queryClient.setQueryData(propertyKeys.detail(updatedProperty.id), updatedProperty)
    },
  })
}

export function useUpdateProperty() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Property> }) =>
      propertyService.updateProperty(id, updates),
    onSuccess: (updatedProperty) => {
      queryClient.setQueryData<Property[]>(propertyKeys.list(), (old) =>
        old?.map((p) => (p.id === updatedProperty.id ? updatedProperty : p))
      )
      queryClient.setQueryData(propertyKeys.detail(updatedProperty.id), updatedProperty)
    },
  })
}

export function useCreateKnowledgeItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      propertyId,
      data,
    }: {
      propertyId: string
      data: { question: string; answer?: string; category: string }
    }) => propertyService.createKnowledgeItem(propertyId, data),
    onSuccess: (newItem, { propertyId }) => {
      queryClient.setQueryData<KnowledgeItem[]>(propertyKeys.knowledge(propertyId), (old) =>
        old ? [...old, newItem] : [newItem]
      )
      // Invalidate summary to refresh counts
      queryClient.invalidateQueries({ queryKey: propertyKeys.summary(propertyId) })
      queryClient.invalidateQueries({ queryKey: propertyKeys.stats(propertyId) })
    },
  })
}

export function useUpdateKnowledgeItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      propertyId,
      itemId,
      data,
    }: {
      propertyId: string
      itemId: string
      data: { answer?: string }
    }) => propertyService.updateKnowledgeItem(propertyId, itemId, data),
    onSuccess: (updatedItem, { propertyId }) => {
      queryClient.setQueryData<KnowledgeItem[]>(propertyKeys.knowledge(propertyId), (old) =>
        old?.map((i) => (i.id === updatedItem.id ? updatedItem : i))
      )
      queryClient.invalidateQueries({ queryKey: propertyKeys.summary(propertyId) })
      queryClient.invalidateQueries({ queryKey: propertyKeys.stats(propertyId) })
    },
  })
}

export function useDeleteKnowledgeItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ propertyId, itemId }: { propertyId: string; itemId: string }) =>
      propertyService.deleteKnowledgeItem(propertyId, itemId),
    onSuccess: (_, { propertyId, itemId }) => {
      queryClient.setQueryData<KnowledgeItem[]>(propertyKeys.knowledge(propertyId), (old) =>
        old?.filter((i) => i.id !== itemId)
      )
      queryClient.invalidateQueries({ queryKey: propertyKeys.summary(propertyId) })
      queryClient.invalidateQueries({ queryKey: propertyKeys.stats(propertyId) })
    },
  })
}

export function useResolveKnowledgeGap() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      propertyId,
      gapId,
      answer,
    }: {
      propertyId: string
      gapId: string
      answer: string
    }) => propertyService.resolveKnowledgeGap(propertyId, gapId, answer),
    onSuccess: (newItem, { propertyId, gapId }) => {
      // Add the new knowledge item
      queryClient.setQueryData<KnowledgeItem[]>(propertyKeys.knowledge(propertyId), (old) =>
        old ? [...old, newItem] : [newItem]
      )
      // Update the gap as resolved
      queryClient.setQueryData<KnowledgeGap[]>(propertyKeys.gaps(propertyId), (old) =>
        old?.map((g) =>
          g.id === gapId
            ? { ...g, resolved: true, resolvedKnowledgeItemId: newItem.id, resolvedAt: new Date().toISOString() }
            : g
        )
      )
      queryClient.invalidateQueries({ queryKey: propertyKeys.summary(propertyId) })
      queryClient.invalidateQueries({ queryKey: propertyKeys.stats(propertyId) })
    },
  })
}
