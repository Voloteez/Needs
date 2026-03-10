/**
 * Google Places API (New) — Text Search Enrichment
 *
 * Enriches Overpass/OSM places with Google ratings, review counts,
 * descriptions, and price levels. Cached in localStorage with 7-day TTL.
 *
 * Requires VITE_GOOGLE_PLACES_API_KEY to be set in .env.
 * If not set, all functions return null gracefully (no-op).
 */

const GOOGLE_PLACES_URL = 'https://places.googleapis.com/v1/places:searchText'
const CACHE_KEY = 'needs-google-places-cache'
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export interface GooglePlaceData {
  rating: number
  userRatingCount: number
  editorialSummary: string
  priceLevel: number | null
  googleMapsUri: string
  fetchedAt: number
}

interface CacheStore {
  [key: string]: GooglePlaceData
}

function getApiKey(): string {
  return import.meta.env.VITE_GOOGLE_PLACES_API_KEY || ''
}

function getCacheStore(): CacheStore {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function setCacheStore(store: CacheStore): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(store))
  } catch {
    localStorage.removeItem(CACHE_KEY)
  }
}

function makeCacheKey(name: string, lat: number, lng: number): string {
  return `${name.toLowerCase().trim()}|${lat.toFixed(4)}|${lng.toFixed(4)}`
}

function mapPriceLevel(googlePrice?: string): number | null {
  if (!googlePrice) return null
  const map: Record<string, number> = {
    PRICE_LEVEL_FREE: 0,
    PRICE_LEVEL_INEXPENSIVE: 1,
    PRICE_LEVEL_MODERATE: 2,
    PRICE_LEVEL_EXPENSIVE: 3,
    PRICE_LEVEL_VERY_EXPENSIVE: 4,
  }
  return map[googlePrice] ?? null
}

async function fetchGooglePlaceData(
  name: string,
  lat: number,
  lng: number,
  city?: string,
): Promise<GooglePlaceData | null> {
  const apiKey = getApiKey()
  if (!apiKey) return null

  const textQuery = city ? `${name}, ${city}` : name

  try {
    const res = await fetch(GOOGLE_PLACES_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.rating,places.userRatingCount,places.editorialSummary,places.priceLevel,places.googleMapsUri',
      },
      body: JSON.stringify({
        textQuery,
        locationBias: {
          circle: {
            center: { latitude: lat, longitude: lng },
            radius: 200,
          },
        },
        maxResultCount: 1,
      }),
    })

    if (!res.ok) return null

    const data = await res.json()
    const place = data.places?.[0]
    if (!place) return null

    return {
      rating: place.rating ?? 0,
      userRatingCount: place.userRatingCount ?? 0,
      editorialSummary: place.editorialSummary?.text ?? '',
      priceLevel: mapPriceLevel(place.priceLevel),
      googleMapsUri: place.googleMapsUri ?? '',
      fetchedAt: Date.now(),
    }
  } catch {
    return null
  }
}

export async function enrichPlace(
  name: string,
  lat: number,
  lng: number,
  city?: string,
): Promise<GooglePlaceData | null> {
  // Check cache first
  const store = getCacheStore()
  const key = makeCacheKey(name, lat, lng)
  const cached = store[key]
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached
  }

  // Fetch from Google
  const data = await fetchGooglePlaceData(name, lat, lng, city)
  if (!data) return null

  // Cache
  store[key] = data
  setCacheStore(store)
  return data
}

/**
 * Enrich multiple places with throttling.
 * Calls onBatchUpdate every `batchSize` places (default 5) for batched re-renders.
 */
export async function enrichPlacesBatch<T extends { name: string }>(
  places: T[],
  getCoords: (place: T) => { lat: number; lng: number },
  city: string | undefined,
  onBatchUpdate: (updates: Map<number, GooglePlaceData>) => void,
  batchSize = 5,
): Promise<void> {
  const apiKey = getApiKey()
  if (!apiKey || places.length === 0) return

  const pending = new Map<number, GooglePlaceData>()
  const DELAY_MS = 150

  for (let i = 0; i < places.length; i++) {
    const place = places[i]
    const coords = getCoords(place)
    const data = await enrichPlace(place.name, coords.lat, coords.lng, city)
    if (data) {
      pending.set(i, data)
    }

    // Flush batch
    if (pending.size >= batchSize || i === places.length - 1) {
      if (pending.size > 0) {
        onBatchUpdate(new Map(pending))
        pending.clear()
      }
    }

    // Throttle
    if (i < places.length - 1) {
      await new Promise(r => setTimeout(r, DELAY_MS))
    }
  }
}
