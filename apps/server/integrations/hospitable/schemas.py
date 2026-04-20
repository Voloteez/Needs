"""
Hospitable API data schemas.

Per 05-integrations.md - Data mapping from Hospitable to Nexus.
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any


@dataclass
class HospitableTokenResponse:
    """Response from Hospitable token endpoint."""
    access_token: str
    refresh_token: str
    token_type: str
    expires_in: int
    scope: str | None = None

    @property
    def access_expires_at(self) -> datetime:
        """Calculate when the access token expires."""
        return datetime.now(timezone.utc) + timedelta(seconds=self.expires_in)


@dataclass
class HospitableUser:
    """User profile from Hospitable API."""
    id: str
    email: str
    name: str
    avatar_url: str | None = None


@dataclass
class HospitableAddress:
    """Property address from Hospitable."""
    street: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None
    postal_code: str | None = None


@dataclass
class HospitableCoordinates:
    """Geographic coordinates."""
    latitude: float
    longitude: float


@dataclass
class HospitableProperty:
    """Property from Hospitable API."""
    id: str
    name: str
    timezone: str | None = None
    address: HospitableAddress | None = None
    coordinates: HospitableCoordinates | None = None
    created_at: str | None = None
    updated_at: str | None = None

    @classmethod
    def from_api_response(cls, data: dict) -> "HospitableProperty":
        """Parse from Hospitable API JSON:API response."""
        attrs = data.get("attributes", data)
        address_data = attrs.get("address", {})
        coords_data = attrs.get("coordinates", {})

        address = HospitableAddress(
            street=address_data.get("street"),
            city=address_data.get("city"),
            state=address_data.get("state"),
            country=address_data.get("country"),
            postal_code=address_data.get("postal_code"),
        ) if address_data else None

        coordinates = HospitableCoordinates(
            latitude=coords_data.get("latitude", 0),
            longitude=coords_data.get("longitude", 0),
        ) if coords_data else None

        return cls(
            id=data.get("id", ""),
            name=attrs.get("name", ""),
            timezone=attrs.get("timezone"),
            address=address,
            coordinates=coordinates,
            created_at=attrs.get("created_at"),
            updated_at=attrs.get("updated_at"),
        )


@dataclass
class HospitableGuest:
    """Guest info from Hospitable API."""
    id: str
    first_name: str
    last_name: str
    email: str | None = None
    phone: str | None = None

    @property
    def full_name(self) -> str:
        """Get full name."""
        return f"{self.first_name} {self.last_name}".strip()

    @classmethod
    def from_api_response(cls, data: dict) -> "HospitableGuest":
        """Parse from Hospitable API JSON:API response."""
        attrs = data.get("attributes", data)
        return cls(
            id=data.get("id", ""),
            first_name=attrs.get("first_name", ""),
            last_name=attrs.get("last_name", ""),
            email=attrs.get("email"),
            phone=attrs.get("phone"),
        )


@dataclass
class HospitableReservation:
    """Reservation from Hospitable API."""
    id: str
    code: str
    platform: str
    arrival_date: str
    departure_date: str
    status: str
    guest_count: int = 1
    conversation_id: str | None = None
    property_id: str | None = None
    guest: HospitableGuest | None = None
    created_at: str | None = None

    @classmethod
    def from_api_response(
        cls,
        data: dict,
        included: list[dict] | None = None,
    ) -> "HospitableReservation":
        """Parse from Hospitable API JSON:API response."""
        attrs = data.get("attributes", data)
        relationships = data.get("relationships", {})

        # Extract property ID from relationships
        property_rel = relationships.get("property", {}).get("data", {})
        property_id = property_rel.get("id") if property_rel else None

        # Extract guest from included data
        guest = None
        guest_rel = relationships.get("guest", {}).get("data", {})
        if guest_rel and included:
            guest_id = guest_rel.get("id")
            for item in included:
                if item.get("type") == "guest" and item.get("id") == guest_id:
                    guest = HospitableGuest.from_api_response(item)
                    break

        return cls(
            id=data.get("id", ""),
            code=attrs.get("code", ""),
            platform=attrs.get("platform", ""),
            arrival_date=attrs.get("arrival_date", ""),
            departure_date=attrs.get("departure_date", ""),
            status=attrs.get("status", ""),
            guest_count=attrs.get("guest_count", 1),
            conversation_id=attrs.get("conversation_id"),
            property_id=property_id,
            guest=guest,
            created_at=attrs.get("created_at"),
        )


@dataclass
class HospitableMessage:
    """Message from Hospitable API."""
    id: str
    body: str
    sender: str  # "guest" or "host"
    sent_at: str

    @classmethod
    def from_api_response(cls, data: dict) -> "HospitableMessage":
        """Parse from Hospitable API JSON:API response."""
        attrs = data.get("attributes", data)
        return cls(
            id=data.get("id", ""),
            body=attrs.get("body", ""),
            sender=attrs.get("sender", ""),
            sent_at=attrs.get("sent_at", ""),
        )
