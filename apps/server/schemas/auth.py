"""
Pydantic schemas for authentication.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr


class HostBase(BaseModel):
    """Base host schema with common fields."""
    email: EmailStr
    name: str
    avatar_url: str | None = None
    language: str = "en"
    timezone: str = "UTC"


class HostCreate(HostBase):
    """Schema for creating a host (internal use)."""
    hospitable_user_id: str


class HostResponse(HostBase):
    """Schema for host in API responses."""
    id: UUID
    hospitable_user_id: str
    last_login_at: datetime | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LoginUrlResponse(BaseModel):
    """Response containing OAuth login URL."""
    url: str
    state: str


class TokenResponse(BaseModel):
    """Response after successful authentication."""
    access_token: str
    token_type: str = "Bearer"
    expires_in: int
    host: HostResponse


class AuthCallbackRequest(BaseModel):
    """Request schema for OAuth callback."""
    code: str
    state: str


class RefreshTokenRequest(BaseModel):
    """Request schema for token refresh."""
    refresh_token: str


class MessageResponse(BaseModel):
    """Generic message response."""
    message: str
    success: bool = True
