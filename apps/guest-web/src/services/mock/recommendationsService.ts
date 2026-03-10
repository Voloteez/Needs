import type { RecommendationsData, Recommendation, RecommendationCategory } from '@/types/recommendations'
import { fetchNearbyPlaces } from '@/services/nearbyPlaces'

const categoryOrder: Array<{ category: RecommendationCategory; label: string; icon: string }> = [
  { category: 'restaurant', label: 'Restaurants', icon: 'restaurant' },
  { category: 'cafe', label: 'Cafés & Bakeries', icon: 'cafe' },
  { category: 'grocery', label: 'Grocery & Shopping', icon: 'grocery' },
  { category: 'attraction', label: 'Things to Do', icon: 'attraction' },
  { category: 'transport', label: 'Getting Around', icon: 'transport' },
  { category: 'pharmacy', label: 'Essentials', icon: 'pharmacy' },
  { category: 'entertainment', label: 'Entertainment', icon: 'entertainment' },
  { category: 'studio', label: 'Studios & Fitness', icon: 'studio' },
]

function groupRecommendations(recs: Recommendation[]) {
  return categoryOrder
    .map(cat => ({
      ...cat,
      recommendations: recs
        .filter(r => r.category === cat.category)
        .sort((a, b) => a.distanceMeters - b.distanceMeters),
    }))
    .filter(cat => cat.recommendations.length > 0)
}

export const mockRecommendationsService = {
  async getRecommendations(
    _accessCode: string,
    coordinates?: { lat: number; lng: number },
    propertyName?: string,
    propertyCity?: string,
  ): Promise<RecommendationsData> {
    // Always use real Overpass API data when coordinates are available
    if (coordinates) {
      const recs = await fetchNearbyPlaces(coordinates, 1500)
      return {
        propertyName: propertyName || 'Your Property',
        propertyCity: propertyCity || '',
        propertyCoordinates: coordinates,
        categories: groupRecommendations(recs),
      }
    }

    throw new Error('No recommendations available — address coordinates needed')
  },
}
