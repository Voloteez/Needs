"""
Foursquare Places API Client.

Real implementation for production use.
Per 05-integrations.md - Primary source for local recommendations.
"""

import logging
from typing import Any

import httpx

from config import settings

logger = logging.getLogger(__name__)


class FoursquareError(Exception):
    """Base exception for Foursquare API errors."""
    pass


class FoursquareRateLimitError(FoursquareError):
    """Rate limit exceeded."""
    pass


# Category mapping per spec
CATEGORY_MAP = {
    "restaurant": "13065",
    "cafe": "13034",
    "bar": "13003",
    "beach": "16015",
    "museum": "10027",
    "park": "16032",
    "shopping": "17000",
    "grocery": "17069",
    "pharmacy": "17035",
    "gas_station": "19007",
    "atm": "11000",
}


def map_preference_to_categories(preference: str) -> list[str]:
    """Map user preference to Foursquare category IDs."""
    mapping = {
        "food": ["13065", "13034"],  # restaurant, cafe
        "drinks": ["13003", "13034"],  # bar, cafe
        "activities": ["10000", "16000"],  # arts, outdoors
        "shopping": ["17000"],
        "essentials": ["17069", "17035"],  # grocery, pharmacy
    }
    return mapping.get(preference, ["13065"])  # Default to restaurants


class FoursquareClient:
    """Foursquare Places API client."""

    BASE_URL = "https://api.foursquare.com/v3"
    DEFAULT_RADIUS = 5000  # meters
    DEFAULT_LIMIT = 10

    def __init__(self):
        self.api_key = settings.FOURSQUARE_API_KEY
        if not self.api_key:
            raise ValueError("FOURSQUARE_API_KEY not configured")
        self.headers = {
            "Authorization": self.api_key,
            "Accept": "application/json",
        }

    async def _make_request(
        self,
        endpoint: str,
        params: dict[str, Any] | None = None,
        timeout: float = 15.0,
    ) -> dict[str, Any]:
        """Make a request to the Foursquare API."""
        url = f"{self.BASE_URL}/{endpoint}"

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                response = await client.get(
                    url,
                    params=params,
                    headers=self.headers,
                )

                if response.status_code == 429:
                    raise FoursquareRateLimitError("Foursquare daily quota exceeded")
                elif response.status_code >= 400:
                    raise FoursquareError(f"Foursquare API error {response.status_code}: {response.text}")

                return response.json()

            except httpx.TimeoutException:
                raise FoursquareError("Foursquare request timed out")
            except httpx.RequestError as e:
                raise FoursquareError(f"Foursquare connection error: {e}")

    async def search_places(
        self,
        lat: float,
        lng: float,
        category: str | None = None,
        categories: list[str] | None = None,
        query: str | None = None,
        radius: int | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        """
        Search for places near coordinates.

        Args:
            lat: Latitude
            lng: Longitude
            category: Single category name (e.g., "restaurant")
            categories: List of Foursquare category IDs
            query: Search query text
            radius: Search radius in meters
            limit: Maximum results

        Returns:
            List of place objects
        """
        params = {
            "ll": f"{lat},{lng}",
            "radius": radius or self.DEFAULT_RADIUS,
            "limit": limit or self.DEFAULT_LIMIT,
            "sort": "RELEVANCE",
        }

        # Handle category filtering
        if categories:
            params["categories"] = ",".join(categories)
        elif category:
            category_id = CATEGORY_MAP.get(category)
            if category_id:
                params["categories"] = category_id

        if query:
            params["query"] = query

        try:
            result = await self._make_request("places/search", params)
            return result.get("results", [])

        except FoursquareError:
            raise
        except Exception as e:
            logger.error(f"Foursquare search_places error: {e}")
            raise FoursquareError(f"Failed to search places: {e}")

    async def get_place_details(
        self,
        place_id: str,
        fields: list[str] | None = None,
    ) -> dict[str, Any]:
        """
        Get details for a specific place.

        Args:
            place_id: Foursquare place ID (fsq_id)
            fields: List of fields to include in response

        Returns:
            Place details object
        """
        default_fields = [
            "name",
            "rating",
            "price",
            "hours",
            "photos",
            "tips",
            "website",
            "tel",
            "location",
            "categories",
        ]
        params = {
            "fields": ",".join(fields or default_fields),
        }

        try:
            result = await self._make_request(f"places/{place_id}", params)
            return result

        except FoursquareError:
            raise
        except Exception as e:
            logger.error(f"Foursquare get_place_details error: {e}")
            raise FoursquareError(f"Failed to get place details: {e}")

    async def get_place_photos(
        self,
        place_id: str,
        limit: int = 4,
    ) -> list[dict[str, Any]]:
        """
        Get photos for a specific place.

        Args:
            place_id: Foursquare place ID
            limit: Maximum number of photos

        Returns:
            List of photo objects with prefix/suffix for URL construction
        """
        params = {"limit": limit}

        try:
            result = await self._make_request(f"places/{place_id}/photos", params)
            return result if isinstance(result, list) else []

        except FoursquareError:
            raise
        except Exception as e:
            logger.error(f"Foursquare get_place_photos error: {e}")
            return []

    def build_photo_url(self, photo: dict[str, Any], size: str = "original") -> str:
        """
        Build a photo URL from Foursquare photo object.

        Args:
            photo: Photo object with prefix and suffix
            size: Size string (e.g., "300x300", "original")

        Returns:
            Complete photo URL
        """
        prefix = photo.get("prefix", "")
        suffix = photo.get("suffix", "")
        return f"{prefix}{size}{suffix}"

    async def search_recommendations(
        self,
        lat: float,
        lng: float,
        preferences: list[str] | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        """
        Search for recommendations based on preferences.

        This is a higher-level method that maps user preferences
        to appropriate Foursquare categories and returns enriched results.

        Args:
            lat: Latitude
            lng: Longitude
            preferences: List of preference strings (e.g., ["food", "activities"])
            limit: Maximum results

        Returns:
            List of recommendation objects with normalized structure
        """
        # Build category list from preferences
        category_ids = set()
        for pref in (preferences or ["food"]):
            category_ids.update(map_preference_to_categories(pref))

        try:
            places = await self.search_places(
                lat=lat,
                lng=lng,
                categories=list(category_ids),
                limit=limit,
            )

            # Normalize the results
            recommendations = []
            for place in places:
                fsq_id = place.get("fsq_id")
                location = place.get("location", {})
                geocodes = place.get("geocodes", {}).get("main", {})
                categories = place.get("categories", [])

                recommendations.append({
                    "id": fsq_id,
                    "source": "foursquare",
                    "name": place.get("name", ""),
                    "category": categories[0].get("name") if categories else "Place",
                    "address": location.get("formatted_address", ""),
                    "distance": place.get("distance"),
                    "latitude": geocodes.get("latitude"),
                    "longitude": geocodes.get("longitude"),
                    "rating": None,  # Need to fetch details for rating
                    "price_level": None,
                })

            return recommendations

        except FoursquareError:
            raise
        except Exception as e:
            logger.error(f"Foursquare search_recommendations error: {e}")
            raise FoursquareError(f"Failed to search recommendations: {e}")
