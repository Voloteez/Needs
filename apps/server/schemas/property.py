"""
Pydantic schemas for properties.
"""

from datetime import datetime, time
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class PropertyBase(BaseModel):
    """Base property schema with common fields."""
    name: str
    display_name: str | None = None
    description: str | None = None
    property_type: str | None = None

    # Location
    address_street: str | None = None
    address_city: str | None = None
    address_state: str | None = None
    address_country: str
    address_postal_code: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None

    # Details
    bedrooms: int | None = None
    bathrooms: Decimal | None = None
    max_guests: int | None = None
    amenities: list[str] = []
    house_rules: str | None = None

    # Images
    photo_url: str | None = None
    photos: list[str] = []

    # Check-in/out
    check_in_time: time | None = None
    check_out_time: time | None = None
    check_in_instructions: str | None = None
    check_out_instructions: str | None = None


class PropertyResponse(PropertyBase):
    """Schema for property in API responses."""
    id: UUID
    host_id: UUID
    hospitable_property_id: str

    # Guest Access
    guest_link_code: str | None = None
    qr_code_url: str | None = None

    # NEEDS Status
    is_selected: bool = False
    status: str = "not_activated"
    is_enabled: bool = True

    # AI Settings
    ai_tone: str = "friendly"
    confidence_threshold: int = 70
    always_escalate_topics: list[str] = []

    # Metrics
    knowledge_completeness: int = 0
    ai_confidence_avg: int = 0
    total_questions: int = 0

    # Sync
    last_synced_at: datetime | None = None
    sync_error: str | None = None

    # Lifecycle
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class GuideSectionInfo(BaseModel):
    """Guide section status for dashboard display."""
    section_id: str
    label: str
    icon: str
    has_content: bool


class PropertyListItem(BaseModel):
    """Minimal property info for list views."""
    id: UUID
    name: str
    display_name: str | None = None
    photo_url: str | None = None
    photos: list[str] = []
    address_city: str | None = None
    address_country: str

    is_selected: bool = False
    status: str = "not_activated"
    is_enabled: bool = True

    knowledge_completeness: int = 0
    total_questions: int = 0
    has_active_guest: bool = False

    # Guide-specific fields for dashboard
    guest_link_code: str | None = None
    qr_code_url: str | None = None
    guide_status: str = "empty"  # 'published' | 'draft' | 'empty'
    guide_completeness: int = 0
    guide_sections: list[GuideSectionInfo] = []

    created_at: datetime | None = None

    class Config:
        from_attributes = True


class PropertyCreate(BaseModel):
    """Schema for creating a new property."""
    name: str
    display_name: str | None = None
    property_type: str | None = "apartment"

    # Location
    address_city: str | None = None
    address_country: str = "Unknown"

    # Details
    bedrooms: int | None = None
    bathrooms: int | None = None
    max_guests: int | None = None
    amenities: list[str] = []
    description: str | None = None
    house_rules: str | None = None

    # Images
    photo_url: str | None = None
    photos: list[str] = []

    # Check-in/out
    check_in_time: str | None = None
    check_out_time: str | None = None
    check_in_instructions: str | None = None


class PropertyUpdate(BaseModel):
    """Schema for updating property settings."""
    display_name: str | None = None

    # NEEDS Status
    is_selected: bool | None = None
    is_enabled: bool | None = None

    # AI Settings
    ai_tone: str | None = Field(None, pattern="^(friendly|professional|casual)$")
    confidence_threshold: int | None = Field(None, ge=50, le=100)
    always_escalate_topics: list[str] | None = None

    # Check-in/out instructions (host can customize)
    check_in_instructions: str | None = None
    check_out_instructions: str | None = None


class PropertyStats(BaseModel):
    """Property statistics for dashboard."""
    total_knowledge_items: int = 0
    answered_items: int = 0
    required_items: int = 0
    required_answered: int = 0
    completeness_percent: int = 0
    can_activate: bool = False
    open_gaps: int = 0


class PropertyPublicResponse(BaseModel):
    """Public property info for guest-facing endpoints."""
    id: UUID
    name: str
    display_name: str | None = None
    photo_url: str | None = None
    address_city: str | None = None
    address_country: str

    class Config:
        from_attributes = True
