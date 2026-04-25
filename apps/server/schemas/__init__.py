"""
Pydantic schemas for API request/response validation.
"""

from schemas.auth import (
    HostBase,
    HostCreate,
    HostResponse,
    LoginUrlResponse,
    TokenResponse,
    AuthCallbackRequest,
    RefreshTokenRequest,
    MessageResponse,
)
from schemas.base import (
    APIResponse,
    PaginatedResponse,
    ErrorDetail,
    ErrorResponse,
    SuccessResponse,
    IDResponse,
    CreatedResponse,
    DeletedResponse,
    success_response,
    paginated_response,
    error_response,
)

__all__ = [
    # Auth
    "HostBase",
    "HostCreate",
    "HostResponse",
    "LoginUrlResponse",
    "TokenResponse",
    "AuthCallbackRequest",
    "RefreshTokenRequest",
    "MessageResponse",
    # Base responses
    "APIResponse",
    "PaginatedResponse",
    "ErrorDetail",
    "ErrorResponse",
    "SuccessResponse",
    "IDResponse",
    "CreatedResponse",
    "DeletedResponse",
    "success_response",
    "paginated_response",
    "error_response",
]
