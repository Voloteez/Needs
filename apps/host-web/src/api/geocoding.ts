/**
 * Geocoding Service using OpenStreetMap Nominatim (free, no API key)
 *
 * Converts a street address to lat/lng coordinates.
 */

interface GeocodingResult {
  lat: number
  lng: number
  displayName: string
}

export async function geocodeAddress(
  street: string,
  city: string,
  postalCode: string,
  country: string,
): Promise<GeocodingResult | null> {
  const query = [street, postalCode, city, country].filter(Boolean).join(', ')
  if (!query.trim()) return null

  try {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      limit: '1',
      addressdetails: '1',
    })

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'User-Agent': 'NeedsAI-PropertyConcierge/1.0' },
    })

    if (!res.ok) return null

    const data = await res.json()
    if (!data.length) return null

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name,
    }
  } catch (err) {
    console.error('Geocoding failed:', err)
    return null
  }
}