"""Geoapify Geocoding API Integration."""

from config import settings


def get_geoapify_client():
    if settings.is_development:
        from integrations.geoapify.mock import MockGeoapifyClient
        return MockGeoapifyClient()
    from integrations.geoapify.client import GeoapifyClient
    return GeoapifyClient()
