"""
External service integrations.

Per 04-architecture.md - uses mock clients in development.
"""

from integrations.hospitable import (
    get_hospitable_client,
    hospitable_client,
    HospitableClient,
    HospitableAPIError,
    HospitableAuthError,
    HospitableRateLimitError,
    HospitableNotFoundError,
    HospitableTokenResponse,
    HospitableUser,
    HospitableProperty,
    HospitableReservation,
    HospitableGuest,
    HospitableMessage,
)
from integrations.gemini import get_gemini_client
from integrations.foursquare import get_foursquare_client
from integrations.tripadvisor import get_tripadvisor_client
from integrations.geoapify import get_geoapify_client
from integrations.resend import get_resend_client
from integrations.r2 import get_r2_client

__all__ = [
    # Hospitable
    "get_hospitable_client",
    "hospitable_client",
    "HospitableClient",
    "HospitableAPIError",
    "HospitableAuthError",
    "HospitableRateLimitError",
    "HospitableNotFoundError",
    "HospitableTokenResponse",
    "HospitableUser",
    "HospitableProperty",
    "HospitableReservation",
    "HospitableGuest",
    "HospitableMessage",
    # AI & APIs
    "get_gemini_client",
    "get_foursquare_client",
    "get_tripadvisor_client",
    "get_geoapify_client",
    "get_resend_client",
    "get_r2_client",
]
