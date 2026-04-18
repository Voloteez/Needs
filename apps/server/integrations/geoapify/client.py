"""
Geoapify Geocoding API Client.

Real implementation for production use.
Per 05-integrations.md - Geocoding fallback when Hospitable doesn't provide coordinates.
"""

import logging
from typing import Any

import httpx

from config import settings

logger = logging.getLogger(__name__)


class GeoapifyError(Exception):
    """Base exception for Geoapify API errors."""
    pass


class GeoapifyQuotaError(GeoapifyError):
    """Daily quota exceeded."""
    pass


class GeoapifyClient:
    """Geoapify Geocoding API client."""

    BASE_URL = "https://api.geoapify.com/v1"
    DAILY_REQUEST_LIMIT = 3000

    def __init__(self):
        self.api_key = settings.GEOAPIFY_API_KEY
        if not self.api_key:
            raise ValueError("GEOAPIFY_API_KEY not configured")

    async def _make_request(
        self,
        endpoint: str,
        params: dict[str, Any] | None = None,
        timeout: float = 10.0,
    ) -> dict[str, Any]:
        """Make a request to the Geoapify API."""
        url = f"{self.BASE_URL}/{endpoint}"

        # API key as query parameter
        request_params = {"apiKey": self.api_key}
        if params:
            request_params.update(params)

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                response = await client.get(
                    url,
                    params=request_params,
                )

                if response.status_code == 429:
                    raise GeoapifyQuotaError("Geoapify daily quota exceeded")
                elif response.status_code >= 400:
                    raise GeoapifyError(f"Geoapify API error {response.status_code}: {response.text}")

                return response.json()

            except httpx.TimeoutException:
                raise GeoapifyError("Geoapify request timed out")
            except httpx.RequestError as e:
                raise GeoapifyError(f"Geoapify connection error: {e}")

    async def geocode(self, address: str) -> dict[str, Any] | None:
        """
        Forward geocoding - convert address to coordinates.

        Args:
            address: Full address string (e.g., "123 Promenade des Anglais, Nice, France")

        Returns:
            Geocoding result dict or None if not found:
            {
                "latitude": float,
                "longitude": float,
                "formatted": str,  # Formatted address
                "city": str,
                "country": str,
                "postcode": str,
            }
        """
        params = {"text": address}

        try:
            result = await self._make_request("geocode/search", params)
            features = result.get("features", [])

            if not features:
                return None

            # Get the first (best) match
            properties = features[0].get("properties", {})

            return {
                "latitude": properties.get("lat"),
                "longitude": properties.get("lon"),
                "formatted": properties.get("formatted"),
                "address_line1": properties.get("address_line1"),
                "city": properties.get("city"),
                "state": properties.get("state"),
                "country": properties.get("country"),
                "postcode": properties.get("postcode"),
            }

        except GeoapifyError:
            raise
        except Exception as e:
            logger.error(f"Geoapify geocode error: {e}")
            return None

    async def reverse_geocode(
        self,
        lat: float,
        lng: float,
    ) -> dict[str, Any] | None:
        """
        Reverse geocoding - convert coordinates to address.

        Args:
            lat: Latitude
            lng: Longitude

        Returns:
            Address dict or None if not found:
            {
                "formatted": str,
                "address_line1": str,
                "city": str,
                "country": str,
            }
        """
        params = {
            "lat": lat,
            "lon": lng,
        }

        try:
            result = await self._make_request("geocode/reverse", params)
            features = result.get("features", [])

            if not features:
                return None

            properties = features[0].get("properties", {})

            return {
                "formatted": properties.get("formatted"),
                "address_line1": properties.get("address_line1"),
                "city": properties.get("city"),
                "state": properties.get("state"),
                "country": properties.get("country"),
                "postcode": properties.get("postcode"),
            }

        except GeoapifyError:
            raise
        except Exception as e:
            logger.error(f"Geoapify reverse_geocode error: {e}")
            return None

    async def autocomplete(
        self,
        text: str,
        limit: int = 5,
        bias_lat: float | None = None,
        bias_lng: float | None = None,
    ) -> list[dict[str, Any]]:
        """
        Address autocomplete suggestions.

        Args:
            text: Partial address text
            limit: Maximum suggestions
            bias_lat: Latitude to bias results towards
            bias_lng: Longitude to bias results towards

        Returns:
            List of address suggestions
        """
        params = {
            "text": text,
            "limit": limit,
        }

        if bias_lat is not None and bias_lng is not None:
            params["bias"] = f"proximity:{bias_lng},{bias_lat}"

        try:
            result = await self._make_request("geocode/autocomplete", params)
            features = result.get("features", [])

            suggestions = []
            for feature in features:
                properties = feature.get("properties", {})
                suggestions.append({
                    "formatted": properties.get("formatted"),
                    "address_line1": properties.get("address_line1"),
                    "city": properties.get("city"),
                    "country": properties.get("country"),
                    "latitude": properties.get("lat"),
                    "longitude": properties.get("lon"),
                })

            return suggestions

        except GeoapifyError:
            raise
        except Exception as e:
            logger.error(f"Geoapify autocomplete error: {e}")
            return []
