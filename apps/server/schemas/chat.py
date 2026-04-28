"""
Pydantic schemas for chat.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


# ==================== Messages ====================


class MessageBase(BaseModel):
    """Base message schema."""
    content: str = Field(..., min_length=1, max_length=2000)


class MessageCreate(MessageBase):
    """Schema for sending a message."""
    pass


class MessageResponse(BaseModel):
    """Schema for message in API responses."""
    id: UUID
    guest_session_id: UUID
    sender: str
    content: str
    confidence: int | None = None
    knowledge_item_ids: list[str] = []
    rich_content: dict | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# ==================== Chat ====================


class ChatResponse(BaseModel):
    """Response after sending a message (includes AI response)."""
    user_message: MessageResponse
    ai_message: MessageResponse | None = None


class ChatHistoryResponse(BaseModel):
    """Response for chat history."""
    messages: list[MessageResponse]
    has_more: bool = False


# ==================== Guest Session ====================


class GuestSessionInfo(BaseModel):
    """Basic guest session info."""
    id: UUID
    status: str
    expires_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class GuestPropertyInfo(BaseModel):
    """Property info visible to guests."""
    id: UUID
    name: str
    display_name: str | None = None
    photo_url: str | None = None
    address_city: str | None = None
    address_country: str
    check_in_time: str | None = None
    check_out_time: str | None = None

    class Config:
        from_attributes = True


class GuestContextResponse(BaseModel):
    """Full context for guest chat page."""
    session: GuestSessionInfo
    property: GuestPropertyInfo
    guest_name: str
    check_in_date: str
    check_out_date: str


# ==================== OTP Verification ====================


class OTPVerifyRequest(BaseModel):
    """Request to verify OTP."""
    otp: str = Field(..., min_length=4, max_length=8)


class OTPVerifyResponse(BaseModel):
    """Response after OTP verification."""
    success: bool
    message: str
    session_token: str | None = None
