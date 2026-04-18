"""
Custom exception classes for NEEDS API.

These exceptions are caught by FastAPI and converted to proper HTTP responses.
"""

from typing import Any


class NexusError(Exception):
    """Base exception for all NEEDS/Nexus errors."""

    code: str = "INTERNAL_ERROR"
    status_code: int = 500
    message: str = "An unexpected error occurred"

    def __init__(
        self,
        message: str | None = None,
        details: dict[str, Any] | None = None,
    ):
        self.message = message or self.__class__.message
        self.details = details or {}
        super().__init__(self.message)

    def to_dict(self) -> dict[str, Any]:
        """Convert exception to API error response format."""
        response: dict[str, Any] = {
            "code": self.code,
            "message": self.message,
        }
        if self.details:
            response["details"] = self.details
        return response


class ValidationError(NexusError):
    """Invalid request data (400)."""

    code = "VALIDATION_ERROR"
    status_code = 400
    message = "Invalid request data"


class AuthenticationError(NexusError):
    """Not authenticated (401)."""

    code = "UNAUTHORIZED"
    status_code = 401
    message = "Not authenticated"


class AuthorizationError(NexusError):
    """Authenticated but not allowed (403)."""

    code = "FORBIDDEN"
    status_code = 403
    message = "You don't have permission to perform this action"


class NotFoundError(NexusError):
    """Resource doesn't exist (404)."""

    code = "NOT_FOUND"
    status_code = 404
    message = "Resource not found"


class ConflictError(NexusError):
    """Resource already exists (409)."""

    code = "CONFLICT"
    status_code = 409
    message = "Resource already exists"


class RateLimitError(NexusError):
    """Too many requests (429)."""

    code = "RATE_LIMITED"
    status_code = 429
    message = "Too many requests. Please try again later."


class ExternalServiceError(NexusError):
    """External service unavailable (503)."""

    code = "SERVICE_UNAVAILABLE"
    status_code = 503
    message = "External service is temporarily unavailable"


class InvalidStateTransition(NexusError):
    """Invalid state machine transition (400)."""

    code = "INVALID_STATE_TRANSITION"
    status_code = 400
    message = "Invalid state transition"


# Convenience aliases for common use cases
class PropertyNotFoundError(NotFoundError):
    """Property not found."""
    message = "Property not found"


class KnowledgeItemNotFoundError(NotFoundError):
    """Knowledge item not found."""
    message = "Knowledge item not found"


class KnowledgeGapNotFoundError(NotFoundError):
    """Knowledge gap not found."""
    message = "Knowledge gap not found"


class EscalationNotFoundError(NotFoundError):
    """Escalation not found."""
    message = "Escalation not found"


class GuestSessionNotFoundError(NotFoundError):
    """Guest session not found."""
    message = "Guest session not found"


class BookingNotFoundError(NotFoundError):
    """Booking not found."""
    message = "Booking not found"


class InvalidOTPError(ValidationError):
    """Invalid or expired OTP."""

    code = "INVALID_OTP"
    message = "Invalid or expired verification code"


class OTPLockedError(AuthorizationError):
    """Too many failed OTP attempts."""

    code = "OTP_LOCKED"
    message = "Too many failed attempts. Please contact the host."


class HospitableAPIError(ExternalServiceError):
    """Hospitable API error."""
    message = "Failed to communicate with Hospitable"


class GeminiAPIError(ExternalServiceError):
    """Gemini API error."""
    message = "AI service is temporarily unavailable"
