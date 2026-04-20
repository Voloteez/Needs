"""
TripAdvisor Content API Client.

Real implementation for production use.
Per 05-integrations.md - Secondary data source for restaurant ratings.
"""

import logging
from typing import Any

import httpx

from config import settings

logger = logging.getLogger(__name__)


class TripAdvisorError(Exception):
    """Base exception for TripAdvisor API errors."""
    pass


class TripAdvisorQuotaError(TripAdvisorError):
    """Monthly quota exceeded."""
    pass


class TripAdvisorClient:
    """TripAdvisor Content API client."""

    BASE_URL = "https://api.content.tripadvisor.com/api/v1"
    MONTHLY_CALL_LIMIT = 5000

    def __init__(self):
        self.api_key = settings.TRIPADVISOR_API_KEY
        if not self.api_key:
            raise ValueError("TRIPADVISOR_API_KEY not configured")

    async def _make_request(
        self,
        endpoint: str,
        params: dict[str, Any] | None = None,
        timeout: float = 15.0,
    ) -> dict[str, Any]:
        """Make a request to the TripAdvisor API."""
        url = f"{self.BASE_URL}/{endpoint}"

        # API key as query parameter per TripAdvisor docs
        request_params = {"key": self.api_key}
        if params:
            request_params.update(params)

        headers = {"accept": "application/json"}

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                response = await client.get(
                    url,
                    params=request_params,
                    headers=headers,
                )

                if response.status_code == 429:
                    raise TripAdvisorQuotaError("TripAdvisor monthly quota exceeded")
                elif response.status_code >= 400:
                    raise TripAdvisorError(f"TripAdvisor API error {response.status_code}: {response.text}")

                return response.json()

            except httpx.TimeoutException:
                raise TripAdvisorError("TripAdvisor request timed out")
            except httpx.RequestError as e:
                raise TripAdvisorError(f"TripAdvisor connection error: {e}")

    async def search_location(
        self,
        query: str,
        category: str = "restaurants",
        language: str = "en",
    ) -> list[dict[str, Any]]:
        """
        Search for a location by name.

        Args:
            query: Search query (e.g., "Le Safari Nice")
            category: Category filter ("restaurants", "hotels", "attractions")
            language: Language code

        Returns:
            List of location search results
        """
        params = {
            "searchQuery": query,
            "category": category,
            "language": language,
        }

        try:
            result = await self._make_request("location/search", params)
            return result.get("data", [])

        except TripAdvisorError:
            raise
        except Exception as e:
            logger.error(f"TripAdvisor search_location error: {e}")
            raise TripAdvisorError(f"Failed to search location: {e}")

    async def get_location_details(
        self,
        location_id: str,
        language: str = "en",
        currency: str = "EUR",
    ) -> dict[str, Any]:
        """
        Get details for a specific location.

        Args:
            location_id: TripAdvisor location ID
            language: Language code
            currency: Currency code

        Returns:
            Location details including rating, reviews, price level
        """
        params = {
            "language": language,
            "currency": currency,
        }

        try:
            result = await self._make_request(f"location/{location_id}/details", params)
            return result

        except TripAdvisorError:
            raise
        except Exception as e:
            logger.error(f"TripAdvisor get_location_details error: {e}")
            raise TripAdvisorError(f"Failed to get location details: {e}")

    async def get_ratings(
        self,
        place_name: str,
        lat: float,
        lng: float,
    ) -> dict[str, Any] | None:
        """
        Get TripAdvisor ratings for a place.

        This is a convenience method that searches for a place and returns
        its rating information.

        Args:
            place_name: Name of the place to search for
            lat: Latitude (for context, included in search)
            lng: Longitude (for context, included in search)

        Returns:
            Rating info dict or None if not found
            {
                "location_id": str,
                "rating": str,  # e.g., "4.5"
                "num_reviews": str,  # e.g., "2341"
                "price_level": str,  # e.g., "$$"
                "web_url": str,
            }
        """
        try:
            # Search for the place
            results = await self.search_location(place_name)

            if not results:
                return None

            # Get the first result's details
            location_id = results[0].get("location_id")
            if not location_id:
                return None

            details = await self.get_location_details(location_id)

            return {
                "location_id": location_id,
                "rating": details.get("rating"),
                "num_reviews": details.get("num_reviews"),
                "price_level": details.get("price_level"),
                "cuisine": details.get("cuisine", []),
                "awards": details.get("awards", []),
                "web_url": details.get("web_url"),
            }

        except TripAdvisorError:
            raise
        except Exception as e:
            logger.error(f"TripAdvisor get_ratings error: {e}")
            return None

    async def get_location_reviews(
        self,
        location_id: str,
        language: str = "en",
        limit: int = 5,
    ) -> list[dict[str, Any]]:
        """
        Get reviews for a location.

        Args:
            location_id: TripAdvisor location ID
            language: Language code
            limit: Maximum number of reviews

        Returns:
            List of review objects
        """
        params = {
            "language": language,
            "limit": limit,
        }

        try:
            result = await self._make_request(f"location/{location_id}/reviews", params)
            return result.get("data", [])

        except TripAdvisorError:
            raise
        except Exception as e:
            logger.error(f"TripAdvisor get_location_reviews error: {e}")
            return []
