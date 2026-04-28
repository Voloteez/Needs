"""
Pydantic schemas for guest API endpoints.

Per 04-architecture.md API contracts.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


# =============================================================================
# Property Lookup (before auth)
# =============================================================================

class GuestPropertyResponse(BaseModel):
    """Response for property lookup by guest code. Per 04-architecture spec."""
    property_name: str
    photo_url: str | None = None
    host_name: str | None = None
    guest_name: str | None = None
    check_in_date: str | None = None
    check_out_date: str | None = None
    has_password: bool = False
    requires_verification: bool = True


# =============================================================================
# OTP Verification
# =============================================================================

class VerifyOTPRequest(BaseModel):
    """Request to verify OTP."""
    code: str = Field(..., description="Guest access code")
    otp: str = Field(..., min_length=6, max_length=6, description="6-digit OTP")


class VerifyOTPResponse(BaseModel):
    """Response for OTP verification. Per 04-architecture spec."""
    verified: bool
    has_password: bool = False


# =============================================================================
# Password Creation
# =============================================================================

class CreatePasswordRequest(BaseModel):
    """Request to create trip password after OTP verification."""
    code: str = Field(..., description="Guest access code")
    password: str = Field(..., min_length=6, description="Trip password (min 6 chars)")


class CreatePasswordResponse(BaseModel):
    """Response for password creation."""
    success: bool


# =============================================================================
# Login
# =============================================================================

class GuestLoginRequest(BaseModel):
    """Request to login with trip password."""
    code: str = Field(..., description="Guest access code")
    password: str = Field(..., description="Trip password")


class GuestLoginResponse(BaseModel):
    """Response for successful guest login."""
    guest_name: str
    property_name: str
    check_in: datetime
    check_out: datetime


# =============================================================================
# Trip Preferences
# =============================================================================

class TripPreferencesRequest(BaseModel):
    """Request to save trip preferences."""
    trip_type: str | None = Field(None, description="leisure, business, romantic, family, other")
    interests: list[str] = Field(default_factory=list, description="List of interests")
    budget: str | None = Field(None, description="budget, midrange, luxury, not_sure")


class TripPreferencesResponse(BaseModel):
    """Response for saving trip preferences."""
    saved: bool


# =============================================================================
# Home Tab
# =============================================================================

class EmergencyContact(BaseModel):
    """Emergency contact info."""
    name: str
    phone: str
    description: str | None = None


class EssentialItem(BaseModel):
    """Single essential Q&A item."""
    question: str
    answer: str


class HomeEssentialsResponse(BaseModel):
    """Response for home essentials data. Per 04-architecture spec."""
    property_name: str
    check_in: str
    check_out: str
    check_in_time: str | None = None
    check_out_time: str | None = None
    wifi_name: str | None = None
    wifi_password: str | None = None
    door_code: str | None = None
    host_name: str
    host_photo: str | None = None
    essentials: list[EssentialItem] = Field(default_factory=list)


# =============================================================================
# Property Info
# =============================================================================

class PropertyInfoResponse(BaseModel):
    """Response for full property information."""
    name: str
    display_name: str | None = None
    description: str | None = None
    address: str
    latitude: float | None = None
    longitude: float | None = None
    photos: list[str] = Field(default_factory=list)
    amenities: list[str] = Field(default_factory=list)
    house_rules: str | None = None
    bedrooms: int | None = None
    bathrooms: float | None = None
    max_guests: int | None = None


# =============================================================================
# Explore / Recommendations
# =============================================================================

class RecommendationItem(BaseModel):
    """Single recommendation item."""
    id: UUID
    name: str
    category: str
    description: str | None = None
    address: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    price_level: str | None = None
    photo_url: str | None = None
    host_notes: str | None = None
    is_featured: bool = False


class ExploreResponse(BaseModel):
    """Response for explore recommendations."""
    recommendations: list[RecommendationItem] = Field(default_factory=list)


# =============================================================================
# Chat
# =============================================================================

class ChatRequest(BaseModel):
    """Request to send a chat message."""
    message: str = Field(..., min_length=1, max_length=2000)


class ChatResponse(BaseModel):
    """Response from AI chat. Per 04-architecture spec."""
    response: str
    confidence: int = Field(..., ge=0, le=100)
    escalated: bool = False
    message_id: UUID


# =============================================================================
# Message History
# =============================================================================

class MessageItem(BaseModel):
    """Single message in chat history. Per 04-architecture spec."""
    id: UUID
    role: str = Field(..., description="guest, ai, or host")
    content: str
    created_at: datetime


class MessagesResponse(BaseModel):
    """Response for message history."""
    messages: list[MessageItem] = Field(default_factory=list)
    has_more: bool = False


# =============================================================================
# Contact Host
# =============================================================================

class ContactHostRequest(BaseModel):
    """Request to contact host directly. Per 04-architecture spec."""
    message: str = Field(..., min_length=1, max_length=2000)
    reason: str = Field("general", description="general, urgent, or complaint")


class ContactHostResponse(BaseModel):
    """Response for contact host."""
    escalation_id: UUID
    message: str = "Your message has been sent to the host"


# =============================================================================
# Checkout
# =============================================================================

class CheckoutResponse(BaseModel):
    """Response for checkout initiation."""
    checkout_confirmed: bool
    message: str = "Thank you for staying with us!"


# =============================================================================
# Review
# =============================================================================

class ReviewRequest(BaseModel):
    """Request to submit a review."""
    rating: int = Field(..., ge=1, le=5, description="Rating from 1-5")
    comment: str | None = Field(None, max_length=2000)


class ReviewResponse(BaseModel):
    """Response for review submission."""
    review_id: UUID
    message: str = "Thank you for your review!"
