"""
Base schemas for standardized API responses.

Per 04-architecture.md - Consistent response format across all endpoints.
"""

from datetime import datetime
from typing import Any, Generic, TypeVar
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    """
    Standard API response wrapper.

    All successful API responses should use this format:
    {
        "data": <response data>,
        "meta": { "timestamp": "...", ... }
    }
    """

    data: T
    meta: dict[str, Any] = Field(default_factory=lambda: {"timestamp": datetime.utcnow().isoformat()})

    model_config = ConfigDict(from_attributes=True)


class PaginatedResponse(BaseModel, Generic[T]):
    """
    Paginated API response wrapper.

    {
        "data": [...],
        "meta": {
            "page": 1,
            "per_page": 20,
            "total": 100,
            "total_pages": 5,
            "timestamp": "..."
        }
    }
    """

    data: list[T]
    meta: dict[str, Any]

    model_config = ConfigDict(from_attributes=True)

    @classmethod
    def create(
        cls,
        items: list[T],
        page: int,
        per_page: int,
        total: int,
    ) -> "PaginatedResponse[T]":
        """Create a paginated response."""
        total_pages = (total + per_page - 1) // per_page
        return cls(
            data=items,
            meta={
                "page": page,
                "per_page": per_page,
                "total": total,
                "total_pages": total_pages,
                "timestamp": datetime.utcnow().isoformat(),
            },
        )


class ErrorDetail(BaseModel):
    """Error detail for API error responses."""

    code: str = Field(..., description="Error code (e.g., 'NOT_FOUND', 'VALIDATION_ERROR')")
    message: str = Field(..., description="Human-readable error message")
    details: dict[str, Any] | None = Field(default=None, description="Additional error details")


class ErrorResponse(BaseModel):
    """
    Standard API error response.

    {
        "error": {
            "code": "ERROR_CODE",
            "message": "Human-readable message",
            "details": {...}
        }
    }
    """

    error: ErrorDetail


class MessageResponse(BaseModel):
    """Simple message response for operations like delete."""

    message: str


class SuccessResponse(BaseModel):
    """Simple success response."""

    success: bool = True
    message: str | None = None


# Common response types
class IDResponse(BaseModel):
    """Response containing just an ID."""

    id: UUID


class CreatedResponse(BaseModel):
    """Response for created resources."""

    id: UUID
    message: str = "Created successfully"


class DeletedResponse(BaseModel):
    """Response for deleted resources."""

    id: UUID
    deleted: bool = True
    message: str = "Deleted successfully"


# Utility functions for creating responses
def success_response(data: Any, **meta_kwargs) -> dict:
    """Create a successful response dict."""
    meta = {"timestamp": datetime.utcnow().isoformat()}
    meta.update(meta_kwargs)
    return {"data": data, "meta": meta}


def paginated_response(
    items: list,
    page: int,
    per_page: int,
    total: int,
) -> dict:
    """Create a paginated response dict."""
    total_pages = (total + per_page - 1) // per_page
    return {
        "data": items,
        "meta": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages,
            "timestamp": datetime.utcnow().isoformat(),
        },
    }


def error_response(
    code: str,
    message: str,
    details: dict | None = None,
) -> dict:
    """Create an error response dict."""
    return {
        "error": {
            "code": code,
            "message": message,
            "details": details,
        }
    }
