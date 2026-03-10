/**
 * Nearby Places Service using Overpass API (OpenStreetMap)
 *
 * Fetches real restaurants, cafes, bars, shops, and attractions
 * near a given set of coordinates. Free, no API key needed.
 */

import type { Recommendation, RecommendationCategory, Coordinates } from '@/types/recommendations'

// Overpass API endpoint (public, free)
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'

// OSM amenity/tourism tags → our categories
const CATEGORY_QUERIES: {
  category: RecommendationCategory
  tags: string[]
  label: string
}[] = [
  { category: 'restaurant',    tags: ['amenity=restaurant', 'amenity=fast_food'],                                                label: 'Restaurants' },
  { category: 'cafe',          tags: ['amenity=cafe', 'shop=bakery'],                                                            label: 'Cafés & Bakeries' },
  { category: 'entertainment', tags: ['amenity=bar', 'amenity=pub', 'amenity=nightclub'],                                        label: 'Entertainment' },
  { category: 'grocery',       tags: ['shop=supermarket', 'shop=convenience', 'amenity=marketplace'],                             label: 'Grocery & Shopping' },
  { category: 'attraction',    tags: ['tourism=museum', 'tourism=attraction', 'tourism=gallery', 'tourism=viewpoint', 'leisure=park'], label: 'Things to Do' },
  { category: 'transport',     tags: ['railway=station', 'public_transport=station'],                                             label: 'Getting Around' },
  { category: 'pharmacy',      tags: ['amenity=pharmacy'],                                                                        label: 'Essentials' },
  { category: 'studio',        tags: ['leisure=fitness_centre', 'leisure=sports_centre', 'leisure=dance', 'amenity=studio'],       label: 'Studios & Fitness' },
]

function buildOverpassQuery(lat: number, lng: number, radiusMeters: number): string {
  // Build a combined query for all categories
  const nodeQueries = CATEGORY_QUERIES.flatMap(cat =>
    cat.tags.map(tag => {
      const [key, value] = tag.split('=')
      return `node["${key}"="${value}"](around:${radiusMeters},${lat},${lng});`
    })
  )

  const wayQueries = CATEGORY_QUERIES.flatMap(cat =>
    cat.tags.map(tag => {
      const [key, value] = tag.split('=')
      return `way["${key}"="${value}"](around:${radiusMeters},${lat},${lng});`
    })
  )

  return `[out:json][timeout:15];(${nodeQueries.join('')}${wayQueries.join('')});out center tags 100;`
}

function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R = 6371000 // Earth radius in meters
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function formatDistance(meters: number): string {
  if (meters < 100) return '1 min walk'
  if (meters < 500) return `${Math.round(meters / 80)} min walk`
  if (meters < 1500) return `${Math.round(meters / 80)} min walk`
  return `${(meters / 1000).toFixed(1)} km`
}

function categorizeElement(tags: Record<string, string>): RecommendationCategory | null {
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food') return 'restaurant'
  if (tags.amenity === 'cafe' || tags.shop === 'bakery') return 'cafe'
  if (tags.amenity === 'bar' || tags.amenity === 'pub' || tags.amenity === 'nightclub') return 'entertainment'
  if (tags.shop === 'supermarket' || tags.shop === 'convenience' || tags.amenity === 'marketplace') return 'grocery'
  if (tags.tourism === 'museum' || tags.tourism === 'attraction' || tags.tourism === 'gallery' || tags.tourism === 'viewpoint' || tags.leisure === 'park') return 'attraction'
  if (tags.railway === 'station' || tags.public_transport === 'station') return 'transport'
  if (tags.amenity === 'pharmacy') return 'pharmacy'
  if (tags.leisure === 'fitness_centre' || tags.leisure === 'sports_centre' || tags.leisure === 'dance' || tags.amenity === 'studio') return 'studio'
  return null
}

function buildDescription(tags: Record<string, string>, category: RecommendationCategory): string {
  const parts: string[] = []
  if (tags.cuisine) {
    parts.push(tags.cuisine.split(';').slice(0, 3).map(c => c.trim().replace(/_/g, ' ')).join(', ') + ' cuisine')
  }
  if (tags.outdoor_seating === 'yes') parts.push('outdoor seating')
  if (tags.wheelchair === 'yes') parts.push('wheelchair accessible')
  if (tags.takeaway === 'yes') parts.push('takeaway available')
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') parts.push('WiFi available')

  if (parts.length > 0) return parts.join(' · ')

  // Fallback descriptions by category
  const fallbacks: Record<RecommendationCategory, string> = {
    restaurant: 'Local restaurant',
    cafe: 'Café',
    entertainment: 'Bar & nightlife',
    grocery: 'Grocery store',
    attraction: 'Point of interest',
    transport: 'Public transport',
    pharmacy: 'Pharmacy',
    studio: 'Fitness & wellness studio',
  }
  return fallbacks[category]
}

function buildTags(tags: Record<string, string>): string[] {
  const result: string[] = []
  if (tags.cuisine) result.push(...tags.cuisine.split(';').slice(0, 2).map(c => c.trim().replace(/_/g, ' ')))
  if (tags.outdoor_seating === 'yes') result.push('terrace')
  if (tags.takeaway === 'yes') result.push('takeaway')
  if (tags.wheelchair === 'yes') result.push('accessible')
  if (tags.organic === 'yes') result.push('organic')
  if (tags.diet_vegan === 'yes' || tags['diet:vegan'] === 'yes') result.push('vegan')
  if (tags.diet_vegetarian === 'yes' || tags['diet:vegetarian'] === 'yes') result.push('vegetarian')
  return result
}

export async function fetchNearbyPlaces(
  center: Coordinates,
  radiusMeters = 1500,
): Promise<Recommendation[]> {
  const query = buildOverpassQuery(center.lat, center.lng, radiusMeters)

  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  })

  if (!res.ok) {
    throw new Error(`Overpass API error: ${res.status}`)
  }

  const data = await res.json()
  const elements: Array<{
    type: string
    id: number
    lat?: number
    lon?: number
    center?: { lat: number; lon: number }
    tags?: Record<string, string>
  }> = data.elements || []

  const recommendations: Recommendation[] = []

  for (const el of elements) {
    const tags = el.tags || {}
    const name = tags.name
    if (!name) continue // Skip unnamed places

    const category = categorizeElement(tags)
    if (!category) continue

    // Get coordinates (nodes have lat/lon directly, ways have center)
    const elLat = el.lat ?? el.center?.lat
    const elLng = el.lon ?? el.center?.lon
    if (!elLat || !elLng) continue

    const distanceMeters = Math.round(haversineDistance(center.lat, center.lng, elLat, elLng))

    const address = [
      tags['addr:housenumber'],
      tags['addr:street'],
    ].filter(Boolean).join(' ') || tags['addr:full'] || ''

    recommendations.push({
      id: `osm-${el.type}-${el.id}`,
      category,
      name,
      description: buildDescription(tags, category),
      address,
      coordinates: { lat: elLat, lng: elLng },
      distance: formatDistance(distanceMeters),
      distanceMeters,
      rating: 0, // OSM doesn't have ratings
      reviewCount: 0,
      hours: tags.opening_hours || undefined,
      phone: tags.phone || tags['contact:phone'] || undefined,
      website: tags.website || tags['contact:website'] || undefined,
      tags: buildTags(tags),
    })
  }

  // Sort by distance and limit per category
  recommendations.sort((a, b) => a.distanceMeters - b.distanceMeters)

  // Limit to ~8 per category to avoid overwhelming the map
  const perCategory = new Map<RecommendationCategory, number>()
  return recommendations.filter(rec => {
    const count = perCategory.get(rec.category) || 0
    if (count >= 8) return false
    perCategory.set(rec.category, count + 1)
    return true
  })
}