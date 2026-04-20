"""
Mock Hospitable Client for Development.

Per 05-integrations.md - Returns realistic test data without API calls.
"""

from datetime import datetime, timedelta
from uuid import uuid4

from integrations.hospitable.schemas import (
    HospitableTokenResponse,
    HospitableUser,
    HospitableProperty,
    HospitableReservation,
    HospitableGuest,
    HospitableMessage,
    HospitableAddress,
    HospitableCoordinates,
)


class MockHospitableClient:
    """Mock client for development - returns realistic test data."""

    def __init__(self, access_token: str | None = None):
        self.access_token = access_token

    def get_authorization_url(self, state: str) -> str:
        """Return mock OAuth URL."""
        return f"https://mock-hospitable.local/oauth?state={state}"

    async def exchange_code(self, code: str) -> HospitableTokenResponse:
        """Return mock tokens."""
        return HospitableTokenResponse(
            access_token=f"mock_access_{uuid4().hex[:16]}",
            refresh_token=f"mock_refresh_{uuid4().hex[:16]}",
            token_type="Bearer",
            expires_in=3600,
            scope="properties:read reservations:read messages:read messages:write",
        )

    async def refresh_tokens(self, refresh_token: str) -> HospitableTokenResponse:
        """Return mock refreshed tokens."""
        return HospitableTokenResponse(
            access_token=f"mock_access_{uuid4().hex[:16]}",
            refresh_token=refresh_token,
            token_type="Bearer",
            expires_in=3600,
        )

    async def get_user_profile(self, access_token: str | None = None) -> HospitableUser:
        """Return mock user profile."""
        return HospitableUser(
            id="mock_user_001",
            email="host@example.com",
            name="Demo Host",
            avatar_url="https://via.placeholder.com/150",
        )

    async def get_properties(self) -> list[HospitableProperty]:
        """Return mock properties."""
        return [
            HospitableProperty(
                id="prop_mock_001",
                name="Sunny Beach House",
                timezone="Europe/Paris",
                address=HospitableAddress(
                    street="123 Promenade des Anglais",
                    city="Nice",
                    state="Provence-Alpes-Cote d'Azur",
                    country="France",
                    postal_code="06000",
                ),
                coordinates=HospitableCoordinates(
                    latitude=43.7102,
                    longitude=7.2620,
                ),
                created_at="2024-01-15T10:00:00Z",
                updated_at="2025-12-01T14:30:00Z",
            ),
            HospitableProperty(
                id="prop_mock_002",
                name="Mountain Chalet",
                timezone="Europe/Paris",
                address=HospitableAddress(
                    street="45 Route des Chalets",
                    city="Chamonix",
                    state="Auvergne-Rhone-Alpes",
                    country="France",
                    postal_code="74400",
                ),
                coordinates=HospitableCoordinates(
                    latitude=45.9237,
                    longitude=6.8694,
                ),
                created_at="2024-03-20T10:00:00Z",
                updated_at="2025-11-15T09:00:00Z",
            ),
        ]

    async def get_property(self, property_id: str) -> HospitableProperty:
        """Return a mock property."""
        properties = await self.get_properties()
        for prop in properties:
            if prop.id == property_id:
                return prop

        # Return first property as fallback
        return properties[0]

    async def get_reservations(
        self,
        property_id: str | None = None,
        include: list[str] | None = None,
    ) -> list[HospitableReservation]:
        """Return mock reservations."""
        today = datetime.now().date()

        return [
            HospitableReservation(
                id="res_mock_001",
                code="MOCKRES001",
                platform="airbnb",
                arrival_date=str(today + timedelta(days=7)),
                departure_date=str(today + timedelta(days=12)),
                status="accepted",
                guest_count=4,
                conversation_id="conv_mock_001",
                property_id=property_id or "prop_mock_001",
                guest=HospitableGuest(
                    id="guest_mock_001",
                    first_name="Marie",
                    last_name="Dupont",
                    email="marie.dupont@example.com",
                    phone="+33612345678",
                ),
                created_at=datetime.now().isoformat(),
            ),
            HospitableReservation(
                id="res_mock_002",
                code="MOCKRES002",
                platform="vrbo",
                arrival_date=str(today + timedelta(days=14)),
                departure_date=str(today + timedelta(days=18)),
                status="accepted",
                guest_count=2,
                conversation_id="conv_mock_002",
                property_id=property_id or "prop_mock_001",
                guest=HospitableGuest(
                    id="guest_mock_002",
                    first_name="Jean",
                    last_name="Martin",
                    email="jean.martin@example.com",
                    phone="+33698765432",
                ),
                created_at=datetime.now().isoformat(),
            ),
        ]

    async def get_reservation(
        self,
        reservation_id: str,
        include: list[str] | None = None,
    ) -> HospitableReservation:
        """Return a mock reservation."""
        reservations = await self.get_reservations()
        for res in reservations:
            if res.id == reservation_id:
                return res
        return reservations[0]

    async def get_reservation_messages(
        self,
        reservation_id: str,
    ) -> list[HospitableMessage]:
        """Return mock messages."""
        return [
            HospitableMessage(
                id="msg_mock_001",
                body="Hi! We're excited about our upcoming stay. What's the WiFi password?",
                sender="guest",
                sent_at=datetime.now().isoformat(),
            ),
            HospitableMessage(
                id="msg_mock_002",
                body="Welcome! The WiFi password is BeachHouse2024. Let me know if you need anything!",
                sender="host",
                sent_at=datetime.now().isoformat(),
            ),
        ]

    async def send_message(
        self,
        reservation_id: str,
        body: str,
    ) -> HospitableMessage:
        """Return mock sent message."""
        print(f"[MOCK] Sending message to reservation {reservation_id}: {body[:50]}...")
        return HospitableMessage(
            id=f"msg_mock_{uuid4().hex[:8]}",
            body=body,
            sender="host",
            sent_at=datetime.now().isoformat(),
        )

    async def respond_to_review(
        self,
        review_id: str,
        body: str,
    ) -> dict:
        """Return mock review response."""
        print(f"[MOCK] Responding to review {review_id}: {body[:50]}...")
        return {
            "id": review_id,
            "type": "review_response",
            "attributes": {
                "body": body,
                "created_at": datetime.now().isoformat(),
            },
        }
