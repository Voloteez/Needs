"""TripAdvisor API Integration (ratings only)."""

from config import settings


def get_tripadvisor_client():
    if settings.is_development:
        from integrations.tripadvisor.mock import MockTripAdvisorClient
        return MockTripAdvisorClient()
    from integrations.tripadvisor.client import TripAdvisorClient
    return TripAdvisorClient()
