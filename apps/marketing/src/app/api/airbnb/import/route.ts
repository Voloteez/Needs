import { NextRequest, NextResponse } from 'next/server'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: CORS_HEADERS })
}

export async function OPTIONS() {
  return json({})
}

/**
 * POST /api/airbnb/import
 *
 * Proxies the Airbnb listing URL to a Python scraper service
 * that uses curl_cffi for TLS fingerprint impersonation.
 *
 * The Python scraper runs as a separate process on port 8123.
 * Start it with: python3 scripts/airbnb_server.py
 */
export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url || typeof url !== 'string') {
      return json({ error: 'Missing url parameter' }, 400)
    }

    const match = url.match(/rooms\/(\d+)/)
    if (!match) {
      return json(
        { error: 'Invalid Airbnb URL. Expected format: airbnb.com/rooms/12345' },
        400
      )
    }

    // Proxy to Python scraper service
    try {
      const scraperResponse = await fetch('http://localhost:8123/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(30000),
      })

      const result = await scraperResponse.json()
      return json(result, scraperResponse.ok ? 200 : 502)
    } catch {
      return json(
        { error: 'Airbnb scraper service is not running. Start it with: python3 scripts/airbnb_server.py' },
        503
      )
    }
  } catch (error) {
    console.error('Airbnb import error:', error)
    return json(
      { error: 'Failed to import listing. Please try again.' },
      500
    )
  }
}
