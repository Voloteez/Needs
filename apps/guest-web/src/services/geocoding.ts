/**
 * Geocoding Service using OpenStreetMap Nominatim (free, no API key)
 */

export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  if (!address.trim()) return null

  try {
    const params = new URLSearchParams({
      q: address,
      format: 'json',
      limit: '1',
    })

    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: { 'User-Agent': 'NeedsAI-GuestGuide/1.0' },
    })

    if (!res.ok) return null

    const data = await res.json()
    if (!data.length) return null

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    }
  } catch {
    return null
  }
}