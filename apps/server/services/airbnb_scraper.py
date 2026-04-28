"""
Airbnb listing scraper service.

Uses curl_cffi for TLS fingerprint impersonation to fetch Airbnb listing pages
and extract structured property data from embedded JSON.

Ported from scripts/airbnb_scrape.py for integration into FastAPI.
"""

import asyncio
import json
import logging
import re

from bs4 import BeautifulSoup
from curl_cffi import requests as curl_requests

logger = logging.getLogger(__name__)


def _scrape_listing_sync(url: str) -> dict:
    """
    Fetch and parse an Airbnb listing page (synchronous).

    Args:
        url: Full Airbnb listing URL (e.g. https://www.airbnb.com/rooms/12345)

    Returns:
        Dict with either {"success": True, "property": {...}} or {"error": "..."}
    """
    match = re.search(r'/rooms/(\d+)', url)
    if not match:
        return {"error": "Invalid Airbnb URL. Expected format: airbnb.com/rooms/12345"}

    listing_id = match.group(1)
    session = curl_requests.Session(impersonate='chrome120')

    # Step 1: Get session cookies from homepage
    try:
        session.get('https://www.airbnb.com', timeout=15)
    except Exception:
        pass  # Continue even if homepage fails

    # Step 2: Fetch listing page with TLS impersonation
    try:
        response = session.get(
            f'https://www.airbnb.com/rooms/{listing_id}',
            headers={
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': 'https://www.airbnb.com/',
            },
            timeout=20,
        )
    except Exception as e:
        logger.error("airbnb_fetch_failed", extra={"listing_id": listing_id, "error": str(e)})
        return {"error": f"Failed to fetch listing: {str(e)}"}

    if response.status_code != 200:
        return {"error": f"Airbnb returned status {response.status_code}"}

    html = response.text

    if '404 Page Not Found' in html and len(html) < 5000:
        return {"error": "Listing not found (404)"}

    # Step 3: Parse embedded data from #data-deferred-state-0
    soup = BeautifulSoup(html, 'html.parser')
    script_el = soup.select('#data-deferred-state-0')

    if not script_el:
        return {"error": "Could not find listing data in page"}

    try:
        raw = re.sub(r'[\s ]+', ' ', script_el[0].getText().strip())
        data = json.loads(raw)
    except (json.JSONDecodeError, Exception) as e:
        return {"error": f"Failed to parse listing data: {str(e)}"}

    niobe = data.get('niobeClientData', [])
    if not niobe or len(niobe) < 1:
        return {"error": "No listing data found in page"}

    details = niobe[0][1]

    # Check for GraphQL errors
    err = details.get('error')
    if err:
        gql_errs = err.get('graphQLErrors', [])
        all_denied = all(
            e.get('extensions', {}).get('errorType') == 'PERMISSION_DENIED'
            for e in gql_errs
        )
        if all_denied and not (
            details.get('data', {})
            .get('presentation', {})
            .get('stayProductDetailPage', {})
            .get('sections', {})
            .get('sections')
        ):
            return {"error": "Listing is unavailable or has been removed"}

    # Step 4: Extract structured data
    pdp = (
        details.get('data', {})
        .get('presentation', {})
        .get('stayProductDetailPage', {})
        .get('sections', {})
    )

    sections = pdp.get('sections', [])
    metadata = pdp.get('metadata', {})

    if not sections:
        return {"error": "No listing sections found — listing may be unavailable"}

    property_data = {
        "airbnbListingId": listing_id,
        "name": "",
        "description": "",
        "photoUrl": "",
        "photos": [],
        "propertyType": "apartment",
        "addressCity": "",
        "addressCountry": "",
        "bedrooms": 0,
        "bathrooms": 0,
        "maxGuests": 0,
        "amenities": [],
        "checkInTime": "",
        "checkOutTime": "",
        "houseRules": "",
        "latitude": 0,
        "longitude": 0,
    }

    # Extract from eventDataLogging metadata
    ev = metadata.get('loggingContext', {}).get('eventDataLogging', {})
    if ev:
        property_data["latitude"] = ev.get('listingLat', 0)
        property_data["longitude"] = ev.get('listingLng', 0)
        property_data["maxGuests"] = ev.get('personCapacity', 0)
        room_type = ev.get('roomType', '')
        if room_type:
            property_data["propertyType"] = _map_property_type(room_type)

    # Extract from sbuiData overview
    sbui = pdp.get('sbuiData', {})
    root_sections = (
        sbui.get('sectionConfiguration', {}).get('root', {}).get('sections', [])
    )
    for section in root_sections:
        sd = section.get('sectionData', {})
        tn = sd.get('__typename', '')
        if tn == 'PdpOverviewV2Section':
            for item in sd.get('overviewItems', []):
                title = item.get('title', '')
                _parse_overview_item(title, property_data)

    # Extract from page sections
    for s in sections:
        sec = s.get('section') or {}
        tn = sec.get('__typename', '')

        if tn == 'PdpTitleSection':
            property_data["name"] = sec.get('title', '')

        elif tn == 'PdpDescriptionSection':
            desc = sec.get('htmlDescription', {}).get('htmlText', '')
            property_data["description"] = re.sub(r'<[^>]+>', '', desc).strip()

        elif tn == 'PhotoTourModalSection':
            items = sec.get('mediaItems', [])
            photos = []
            for m in items:
                url = m.get('baseUrl', '')
                if url:
                    photos.append(url)
            property_data["photos"] = photos[:20]
            if photos:
                property_data["photoUrl"] = photos[0]

        elif tn == 'AmenitiesSection':
            groups = sec.get('seeAllAmenitiesGroups', [])
            amenities = []
            for g in groups:
                for a in g.get('amenities', []):
                    if a.get('available', True):
                        title = a.get('title', '')
                        if title:
                            amenities.append(title)
            property_data["amenities"] = amenities

        elif tn == 'PoliciesSection':
            rules_sections = sec.get('houseRulesSections', [])
            rules = []
            for rs in rules_sections:
                for item in rs.get('items', []):
                    title = item.get('title', '')
                    if title and title != 'Additional rules':
                        rules.append(title)
            property_data["houseRules"] = '. '.join(rules)

            for rs in rules_sections:
                for item in rs.get('items', []):
                    title = item.get('title', '')
                    if 'check-in' in title.lower() or 'checkin' in title.lower():
                        time_match = re.search(r'(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)', title)
                        if time_match:
                            property_data["checkInTime"] = time_match.group(1)
                    elif 'checkout' in title.lower() or 'check-out' in title.lower():
                        time_match = re.search(r'(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)', title)
                        if time_match:
                            property_data["checkOutTime"] = time_match.group(1)

        elif tn == 'LocationSection':
            for loc_detail in (sec.get('seeAllLocationDetails') or []):
                title = loc_detail.get('title', '')
                if title:
                    property_data["addressCity"] = title

    # Fallback: extract city from title pattern "... in Paris, France"
    if not property_data["addressCity"] and property_data["name"]:
        city_match = re.search(r'(?:in|à)\s+([^,·\-]+)', property_data["name"], re.IGNORECASE)
        if city_match:
            property_data["addressCity"] = city_match.group(1).strip()

    logger.info(
        "airbnb_scrape_success",
        extra={"listing_id": listing_id, "name": property_data["name"]},
    )

    return {"success": True, "property": property_data}


def _map_property_type(room_type: str) -> str:
    t = room_type.lower()
    if 'house' in t or 'maison' in t or 'cottage' in t:
        return 'house'
    if 'villa' in t or 'chalet' in t:
        return 'villa'
    return 'apartment'


def _parse_overview_item(title: str, data: dict):
    """Parse overview items like '2 guests', '1 bedroom', '1 bath'."""
    match = re.match(r'(\d+)\s+(guest|bedroom|bed(?:room)?|bath)', title, re.IGNORECASE)
    if not match:
        return
    count = int(match.group(1))
    kind = match.group(2).lower()
    if 'guest' in kind:
        data["maxGuests"] = count
    elif 'bedroom' in kind:
        data["bedrooms"] = count
    elif 'bath' in kind:
        data["bathrooms"] = count


async def scrape_airbnb_listing(url: str) -> dict:
    """
    Async wrapper for Airbnb listing scraper.

    Runs the synchronous scraper in a thread pool to avoid blocking
    the FastAPI event loop (scraping takes ~20 seconds).

    Args:
        url: Full Airbnb listing URL

    Returns:
        Dict with either {"success": True, "property": {...}} or {"error": "..."}
    """
    return await asyncio.to_thread(_scrape_listing_sync, url)
