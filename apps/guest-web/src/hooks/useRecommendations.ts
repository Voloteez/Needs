import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useRef } from 'react'
import { mockRecommendationsService } from '@/services/mock/recommendationsService'
import { enrichPlacesBatch, type GooglePlaceData } from '@/services/googlePlaces'
import type { RecommendationsData } from '@/types/recommendations'

export function useRecommendations(
  accessCode: string,
  coordinates?: { lat: number; lng: number },
  propertyName?: string,
  propertyCity?: string,
) {
  const query = useQuery({
    queryKey: ['recommendations', accessCode, coordinates?.lat, coordinates?.lng],
    queryFn: () =>
      mockRecommendationsService.getRecommendations(accessCode, coordinates, propertyName, propertyCity),
    enabled: !!accessCode,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  })

  const [enrichedData, setEnrichedData] = useState<RecommendationsData | undefined>()
  const enrichedForRef = useRef<string>('')

  useEffect(() => {
    if (!query.data) {
      setEnrichedData(undefined)
      return
    }

    // Build a fingerprint to avoid re-enriching the same data
    const fingerprint = query.data.categories.map(c => c.recommendations.map(r => r.id).join(',')).join('|')
    if (enrichedForRef.current === fingerprint) return
    enrichedForRef.current = fingerprint

    // Show Overpass data immediately
    setEnrichedData(query.data)

    // Build flat index mapping back to categories
    const allRecs: { catIdx: number; recIdx: number }[] = []
    query.data.categories.forEach((cat, catIdx) => {
      cat.recommendations.forEach((_rec, recIdx) => {
        allRecs.push({ catIdx, recIdx })
      })
    })

    if (allRecs.length === 0) return

    // Deep clone for progressive mutation
    const working = JSON.parse(JSON.stringify(query.data)) as RecommendationsData
    const flatRecs = allRecs.map(({ catIdx, recIdx }) => working.categories[catIdx].recommendations[recIdx])

    enrichPlacesBatch(
      flatRecs,
      (rec) => rec.coordinates,
      propertyCity,
      (updates: Map<number, GooglePlaceData>) => {
        for (const [index, googleData] of updates) {
          const { catIdx, recIdx } = allRecs[index]
          const rec = working.categories[catIdx].recommendations[recIdx]
          if (googleData.rating > 0) rec.rating = googleData.rating
          if (googleData.userRatingCount > 0) rec.reviewCount = googleData.userRatingCount
          if (googleData.editorialSummary) rec.description = googleData.editorialSummary
          if (googleData.priceLevel !== null) rec.priceLevel = googleData.priceLevel as 1 | 2 | 3 | 4
        }
        setEnrichedData(JSON.parse(JSON.stringify(working)))
      },
    )
  }, [query.data, propertyCity])

  return {
    ...query,
    data: enrichedData ?? query.data,
  }
}
