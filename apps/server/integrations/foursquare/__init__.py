"""Foursquare Places API Integration."""

from config import settings


def get_foursquare_client():
    """Get Foursquare client (mock in development)."""
    if settings.is_development:
        from integrations.foursquare.mock import MockFoursquareClient
        return MockFoursquareClient()
    from integrations.foursquare.client import FoursquareClient
    return FoursquareClient()
