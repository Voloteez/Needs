"""
Hospitable Connect API v2 Client.

Per 05-integrations.md - Real implementation for production use.
"""

from typing import Any
from urllib.parse import urlencode

import httpx

from config import settings
from integrations.hospitable.schemas import (
    HospitableTokenResponse,
    HospitableUser,
    HospitableProperty,
    HospitableReservation,
    HospitableMessage,
)


# Hospitable Connect endpoints (not Public API — Connect lets end-users link Airbnb)
HOSPITABLE_AUTH_URL = "https://auth.hospitable.com/oauth/authorize"
HOSPITABLE_TOKEN_URL = "https://auth.hospitable.com/oauth/token"
HOSPITABLE_API_BASE = "https://public.api.hospitable.com/v2"


class HospitableAPIError(Exception):
    """Base exception for Hospitable API errors."""

    def __init__(
        self,
        message: str,
        status_code: int | None = None,
        response: dict | None = None,
    ):
        super().__init__(message)
        self.status_code = status_code
        self.response = response


class HospitableAuthError(HospitableAPIError):
    """Token expired or invalid."""
    pass


class HospitableRateLimitError(HospitableAPIError):
    """Rate limit exceeded."""
    pass


class HospitableNotFoundError(HospitableAPIError):
    """Resource not found."""
    pass


class HospitableClient:
    """
    Client for Hospitable Connect API v2.

    Handles OAuth authentication and API calls.
    """

    def __init__(self, access_token: str | None = None):
        self.client_id = settings.HOSPITABLE_CLIENT_ID
        self.client_secret = settings.HOSPITABLE_CLIENT_SECRET
        self.redirect_uri = settings.HOSPITABLE_REDIRECT_URI
        self.access_token = access_token

    def get_authorization_url(self, state: str) -> str:
        """
        Build the Hospitable OAuth authorization URL.

        Args:
            state: Random state token for CSRF protection

        Returns:
            Full authorization URL to redirect user to
        """
        params = {
            "client_id": self.client_id,
            "redirect_uri": self.redirect_uri,
            "response_type": "code",
            "state": state,
            "scope": "properties:read reservations:read financials:read messages:read messages:write reviews:read reviews:write",
        }
        return f"{HOSPITABLE_AUTH_URL}?{urlencode(params)}"

    async def exchange_code(self, code: str) -> HospitableTokenResponse:
        """
        Exchange authorization code for access and refresh tokens.

        Args:
            code: The authorization code from OAuth callback

        Returns:
            Token response with access_token, refresh_token, etc.

        Raises:
            HospitableAPIError: If token exchange fails
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                HOSPITABLE_TOKEN_URL,
                data={
                    "grant_type": "authorization_code",
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "redirect_uri": self.redirect_uri,
                    "code": code,
                },
                headers={
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept": "application/json",
                },
            )

            if response.status_code != 200:
                raise HospitableAPIError(
                    f"Token exchange failed: {response.text}",
                    status_code=response.status_code,
                    response=response.json() if response.text else None,
                )

            data = response.json()
            return HospitableTokenResponse(
                access_token=data["access_token"],
                refresh_token=data["refresh_token"],
                token_type=data.get("token_type", "Bearer"),
                expires_in=data.get("expires_in", 3600),
                scope=data.get("scope"),
            )

    async def refresh_tokens(self, refresh_token: str) -> HospitableTokenResponse:
        """
        Refresh access token using refresh token.

        Args:
            refresh_token: The refresh token

        Returns:
            New token response

        Raises:
            HospitableAuthError: If refresh fails
        """
        async with httpx.AsyncClient() as client:
            response = await client.post(
                HOSPITABLE_TOKEN_URL,
                data={
                    "grant_type": "refresh_token",
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "refresh_token": refresh_token,
                },
                headers={
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept": "application/json",
                },
            )

            if response.status_code != 200:
                raise HospitableAuthError(
                    f"Token refresh failed: {response.text}",
                    status_code=response.status_code,
                    response=response.json() if response.text else None,
                )

            data = response.json()
            return HospitableTokenResponse(
                access_token=data["access_token"],
                refresh_token=data.get("refresh_token", refresh_token),
                token_type=data.get("token_type", "Bearer"),
                expires_in=data.get("expires_in", 3600),
                scope=data.get("scope"),
            )

    async def _make_request(
        self,
        method: str,
        endpoint: str,
        **kwargs: Any,
    ) -> dict:
        """
        Make an authenticated request to Hospitable API.

        Args:
            method: HTTP method (GET, POST, etc.)
            endpoint: API endpoint (e.g., "/properties")
            **kwargs: Additional arguments passed to httpx

        Returns:
            JSON response data

        Raises:
            HospitableAPIError: If request fails
        """
        if not self.access_token:
            raise HospitableAuthError("No access token provided")

        url = f"{HOSPITABLE_API_BASE}{endpoint}"
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
            **kwargs.pop("headers", {}),
        }

        async with httpx.AsyncClient() as client:
            response = await client.request(
                method,
                url,
                headers=headers,
                **kwargs,
            )

            if response.status_code == 401:
                raise HospitableAuthError(
                    "Token expired or invalid",
                    status_code=response.status_code,
                )
            if response.status_code == 404:
                raise HospitableNotFoundError(
                    "Resource not found",
                    status_code=response.status_code,
                )
            if response.status_code == 429:
                retry_after = response.headers.get("Retry-After", "60")
                raise HospitableRateLimitError(
                    f"Rate limited, retry after {retry_after}s",
                    status_code=response.status_code,
                )
            if response.status_code >= 400:
                raise HospitableAPIError(
                    f"API request failed: {response.text}",
                    status_code=response.status_code,
                    response=response.json() if response.text else None,
                )

            return response.json()

    async def get_user_profile(self, access_token: str | None = None) -> HospitableUser:
        """
        Get the authenticated user's profile.

        Args:
            access_token: Optional token override

        Returns:
            User profile data
        """
        if access_token:
            self.access_token = access_token

        data = await self._make_request("GET", "/me")
        user_data = data.get("data", data)

        return HospitableUser(
            id=str(user_data.get("id", user_data.get("user_id", ""))),
            email=user_data.get("email", ""),
            name=user_data.get("name", user_data.get("full_name", "")),
            avatar_url=user_data.get("avatar_url", user_data.get("avatar")),
        )

    async def get_properties(self) -> list[HospitableProperty]:
        """Get all properties for the authenticated user."""
        data = await self._make_request("GET", "/properties")
        return [
            HospitableProperty.from_api_response(item)
            for item in data.get("data", [])
        ]

    async def get_property(self, property_id: str) -> HospitableProperty:
        """Get a specific property by ID."""
        data = await self._make_request("GET", f"/properties/{property_id}")
        return HospitableProperty.from_api_response(data.get("data", data))

    async def get_reservations(
        self,
        property_id: str | None = None,
        include: list[str] | None = None,
    ) -> list[HospitableReservation]:
        """
        Get reservations.

        Args:
            property_id: Optional filter by property
            include: Optional related resources (guest, properties, financials)

        Returns:
            List of reservations
        """
        params = {}
        if property_id:
            params["filter[property_id]"] = property_id
        if include:
            params["include"] = ",".join(include)

        data = await self._make_request("GET", "/reservations", params=params)
        included = data.get("included", [])

        return [
            HospitableReservation.from_api_response(item, included)
            for item in data.get("data", [])
        ]

    async def get_reservation(
        self,
        reservation_id: str,
        include: list[str] | None = None,
    ) -> HospitableReservation:
        """Get a specific reservation by ID."""
        params = {}
        if include:
            params["include"] = ",".join(include)

        data = await self._make_request(
            "GET",
            f"/reservations/{reservation_id}",
            params=params,
        )
        included = data.get("included", [])
        return HospitableReservation.from_api_response(
            data.get("data", data),
            included,
        )

    async def get_reservation_messages(
        self,
        reservation_id: str,
    ) -> list[HospitableMessage]:
        """Get messages for a reservation."""
        data = await self._make_request(
            "GET",
            f"/reservations/{reservation_id}/messages",
        )
        return [
            HospitableMessage.from_api_response(item)
            for item in data.get("data", [])
        ]

    async def send_message(
        self,
        reservation_id: str,
        body: str,
    ) -> HospitableMessage:
        """
        Send a message to guest via their booking channel.

        Rate limits: 2 msg/min/reservation, 50 msg/5min total

        Args:
            reservation_id: The reservation ID
            body: Message content

        Returns:
            The sent message
        """
        data = await self._make_request(
            "POST",
            f"/reservations/{reservation_id}/messages",
            json={"body": body},
        )
        return HospitableMessage.from_api_response(data.get("data", data))

    async def respond_to_review(
        self,
        review_id: str,
        body: str,
    ) -> dict:
        """
        Respond to a guest review.

        Args:
            review_id: The review ID
            body: Response content

        Returns:
            Response data
        """
        return await self._make_request(
            "POST",
            f"/reviews/{review_id}/response",
            json={"body": body},
        )


# Global client instance for OAuth flows (no token needed)
hospitable_client = HospitableClient()
