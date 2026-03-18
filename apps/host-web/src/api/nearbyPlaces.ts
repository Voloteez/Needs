/**
 * Nearby Places Service using Overpass API (OpenStreetMap)
 *
 * Fetches real restaurants, cafes, bars, studios, and more
 * near a given set of coordinates. Free, no API key needed.
 */

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'

export type PlaceCategory =
  | 'restaurant'
  | 'cafe'
  | 'entertainment'
  | 'grocery'
  | 'attraction'
  | 'transport'
  | 'pharmacy'
  | 'studio'

export interface NearbyPlace {
  id: string
  name: string
  category: PlaceCategory
  description: string
  address: string
  distance: string
  distanceMeters: number
  icon: string
  lat: number
  lng: number
  hours?: string
  rating?: number
  reviewCount?: number
  priceLevel?: number
  googleMapsUri?: string
  website?: string
  phone?: string
  tags?: string[]
}

const CATEGORY_TAGS: { category: PlaceCategory; tags: string[] }[] = [
  { category: 'restaurant',    tags: ['amenity=restaurant', 'amenity=fast_food'] },
  { category: 'cafe',          tags: ['amenity=cafe', 'shop=bakery'] },
  { category: 'entertainment', tags: ['amenity=bar', 'amenity=pub', 'amenity=nightclub'] },
  { category: 'grocery',       tags: ['shop=supermarket', 'shop=convenience'] },
  { category: 'attraction',    tags: ['tourism=museum', 'tourism=attraction', 'tourism=gallery', 'leisure=park'] },
  { category: 'transport',     tags: ['railway=station', 'public_transport=station'] },
  { category: 'pharmacy',      tags: ['amenity=pharmacy'] },
  { category: 'studio',        tags: ['leisure=fitness_centre', 'leisure=sports_centre', 'leisure=dance', 'amenity=studio'] },
]

function buildQuery(lat: number, lng: number, radius: number): string {
  const parts = CATEGORY_TAGS.flatMap(cat =>
    cat.tags.map(tag => {
      const [key, value] = tag.split('=')
      return `node["${key}"="${value}"](around:${radius},${lat},${lng});way["${key}"="${value}"](around:${radius},${lat},${lng});`
    })
  )
  return `[out:json][timeout:15];(${parts.join('')});out center tags 80;`
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function formatDist(meters: number): string {
  if (meters < 100) return '1 min'
  if (meters < 1500) return `${Math.round(meters / 80)} min`
  return `${(meters / 1000).toFixed(1)} km`
}

function categorize(tags: Record<string, string>): PlaceCategory | null {
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food') return 'restaurant'
  if (tags.amenity === 'cafe' || tags.shop === 'bakery') return 'cafe'
  if (tags.amenity === 'bar' || tags.amenity === 'pub' || tags.amenity === 'nightclub') return 'entertainment'
  if (tags.shop === 'supermarket' || tags.shop === 'convenience') return 'grocery'
  if (tags.tourism === 'museum' || tags.tourism === 'attraction' || tags.tourism === 'gallery' || tags.leisure === 'park') return 'attraction'
  if (tags.railway === 'station' || tags.public_transport === 'station') return 'transport'
  if (tags.amenity === 'pharmacy') return 'pharmacy'
  if (tags.leisure === 'fitness_centre' || tags.leisure === 'sports_centre' || tags.leisure === 'dance' || tags.amenity === 'studio') return 'studio'
  return null
}

function describe(tags: Record<string, string>, category: PlaceCategory): string {
  const parts: string[] = []

  // Cuisine info
  if (tags.cuisine) {
    const cuisines = tags.cuisine.split(';').slice(0, 3).map(c => c.trim().replace(/_/g, ' '))
    parts.push(cuisines.join(', '))
  }

  // Specific type info from OSM
  if (tags.amenity === 'fast_food') parts.push('Fast food')
  if (tags.shop === 'bakery') parts.push('Bakery')
  if (tags.amenity === 'pub') parts.push('Pub')
  if (tags.amenity === 'nightclub') parts.push('Nightclub')
  if (tags.tourism === 'museum') parts.push('Museum')
  if (tags.tourism === 'gallery') parts.push('Art gallery')
  if (tags.leisure === 'park') parts.push('Park')

  // Description or note from OSM
  if (tags.description) parts.push(tags.description)
  else if (tags.note) parts.push(tags.note)

  if (parts.length > 0) return parts.join(' · ')

  const fallbacks: Record<PlaceCategory, string> = {
    restaurant: 'Local restaurant', cafe: 'Café', entertainment: 'Bar & nightlife',
    grocery: 'Grocery store', attraction: 'Point of interest', transport: 'Public transport',
    pharmacy: 'Pharmacy', studio: 'Fitness & wellness studio',
  }
  return fallbacks[category]
}

function extractTags(tags: Record<string, string>): string[] {
  const result: string[] = []
  if (tags.outdoor_seating === 'yes') result.push('Outdoor seating')
  if (tags.takeaway === 'yes' || tags.takeaway === 'only') result.push('Takeaway')
  if (tags.delivery === 'yes') result.push('Delivery')
  if (tags.wheelchair === 'yes') result.push('Wheelchair accessible')
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') result.push('Free WiFi')
  if (tags.dog === 'yes') result.push('Dog friendly')
  if (tags.organic === 'yes' || tags.organic === 'only') result.push('Organic')
  if (tags.diet_vegan === 'yes' || tags.diet_vegan === 'only') result.push('Vegan options')
  if (tags.diet_vegetarian === 'yes' || tags.diet_vegetarian === 'only') result.push('Vegetarian options')
  if (tags.reservation === 'yes' || tags.reservation === 'required') result.push('Reservations')
  if (tags.air_conditioning === 'yes') result.push('Air conditioned')
  return result
}

export async function fetchNearbyPlaces(lat: number, lng: number, radius = 1500): Promise<NearbyPlace[]> {
  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(buildQuery(lat, lng, radius))}`,
  })
  if (!res.ok) throw new Error(`Overpass API error: ${res.status}`)

  const data = await res.json()
  const places: NearbyPlace[] = []

  for (const el of data.elements || []) {
    const tags = el.tags || {}
    if (!tags.name) continue
    const category = categorize(tags)
    if (!category) continue
    const elLat = el.lat ?? el.center?.lat
    const elLng = el.lon ?? el.center?.lon
    if (!elLat || !elLng) continue

    const dist = Math.round(haversine(lat, lng, elLat, elLng))
    const addr = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ') || tags['addr:full'] || ''

    places.push({
      id: `osm-${el.type}-${el.id}`,
      name: tags.name,
      category,
      icon: category, // icon name matches category for SVG lookup
      description: describe(tags, category),
      address: addr,
      distance: formatDist(dist),
      distanceMeters: dist,
      lat: elLat,
      lng: elLng,
      hours: tags.opening_hours,
      website: tags.website || tags['contact:website'],
      phone: tags.phone || tags['contact:phone'],
      tags: extractTags(tags),
    })
  }

  places.sort((a, b) => a.distanceMeters - b.distanceMeters)

  // Limit to 8 per category
  const count = new Map<PlaceCategory, number>()
  return places.filter(p => {
    const c = count.get(p.category) || 0
    if (c >= 8) return false
    count.set(p.category, c + 1)
    return true
  })
}
