"""Mock Foursquare Client for development."""

from typing import Any


class MockFoursquareClient:
    """Mock Foursquare client for development."""

    async def search_places(
        self,
        lat: float,
        lng: float,
        category: str,
        limit: int = 10,
    ) -> list[dict[str, Any]]:
        """Return mock places."""
        mock_places = [
            {
                "id": "mock_1",
                "name": "Le Petit Bistro",
                "category": "restaurant",
                "address": "123 Mock Street",
                "distance_meters": 500,
                "rating": 4.5,
                "price_level": 2,
                "photo_url": None,
                "coordinates": {"lat": lat + 0.001, "lng": lng + 0.001},
            },
            {
                "id": "mock_2",
                "name": "Café Central",
                "category": "cafe",
                "address": "456 Mock Avenue",
                "distance_meters": 750,
                "rating": 4.2,
                "price_level": 1,
                "photo_url": None,
                "coordinates": {"lat": lat + 0.002, "lng": lng - 0.001},
            },
        ]
        return [p for p in mock_places if category in ["all", p["category"]]][:limit]

    async def get_place_details(self, place_id: str) -> dict[str, Any]:
        """Return mock place details."""
        return {
            "id": place_id,
            "name": "Mock Place",
            "description": "A wonderful mock place for development",
            "hours": "Mon-Fri 9:00-22:00",
            "phone": "+1234567890",
            "website": "https://example.com",
        }
