"""
Hospitable Connect API v2 integration.

Per 05-integrations.md - OAuth and API client for property management sync.
"""

from config import settings
from integrations.hospitable.schemas import (
    HospitableTokenResponse,
    HospitableUser,
    HospitableProperty,
    HospitableReservation,
    HospitableGuest,
    HospitableMessage,
)
from integrations.hospitable.client import (
    HospitableClient,
    HospitableAPIError,
    HospitableAuthError,
    HospitableRateLimitError,
    HospitableNotFoundError,
)


def get_hospitable_client(access_token: str | None = None):
    """
    Get the appropriate Hospitable client based on environment.

    In development, returns a mock client.
    In production, returns the real API client.

    Args:
        access_token: OAuth access token for authenticated requests

    Returns:
        HospitableClient or MockHospitableClient
    """
    if settings.is_development:
        from integrations.hospitable.mock import MockHospitableClient
        return MockHospitableClient()
    return HospitableClient(access_token)


# Backwards compatibility - global client for OAuth flows (no token needed)
hospitable_client = HospitableClient()


__all__ = [
    # Client
    "get_hospitable_client",
    "hospitable_client",
    "HospitableClient",
    # Errors
    "HospitableAPIError",
    "HospitableAuthError",
    "HospitableRateLimitError",
    "HospitableNotFoundError",
    # Schemas
    "HospitableTokenResponse",
    "HospitableUser",
    "HospitableProperty",
    "HospitableReservation",
    "HospitableGuest",
    "HospitableMessage",
]
