"""
Pydantic schemas for knowledge items and gaps.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


# ==================== Knowledge Items ====================


class KnowledgeItemBase(BaseModel):
    """Base knowledge item schema."""
    question: str = Field(..., min_length=1, max_length=1000)
    answer: str | None = Field(None, max_length=5000)
    category: str = Field(..., pattern="^(critical|amenity|local|house_rules|other)$")
    is_required: bool = False


class KnowledgeItemCreate(KnowledgeItemBase):
    """Schema for creating a knowledge item."""
    source: str = Field("host_added", pattern="^(ai_generated|host_added|escalation)$")
    media: list[dict] = []


class KnowledgeItemUpdate(BaseModel):
    """Schema for updating a knowledge item."""
    question: str | None = Field(None, min_length=1, max_length=1000)
    answer: str | None = Field(None, max_length=5000)
    category: str | None = Field(None, pattern="^(critical|amenity|local|house_rules|other)$")
    media: list[dict] | None = None


class KnowledgeItemResponse(KnowledgeItemBase):
    """Schema for knowledge item in API responses."""
    id: UUID
    property_id: UUID
    source: str
    media: list[dict] = []

    # Usage tracking
    times_used: int = 0
    last_used_at: datetime | None = None

    # Lifecycle
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class KnowledgeItemListItem(BaseModel):
    """Minimal knowledge item for list views."""
    id: UUID
    question: str
    answer: str | None = None
    category: str
    is_required: bool = False
    source: str
    times_used: int = 0

    class Config:
        from_attributes = True


# ==================== Knowledge Gaps ====================


class KnowledgeGapResponse(BaseModel):
    """Schema for knowledge gap in API responses."""
    id: UUID
    property_id: UUID
    guest_session_id: UUID | None = None

    question: str
    attempts: int = 1

    resolved: bool = False
    resolved_knowledge_item_id: UUID | None = None
    resolved_at: datetime | None = None

    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class KnowledgeGapResolve(BaseModel):
    """Schema for resolving a knowledge gap by adding an answer."""
    answer: str = Field(..., min_length=1, max_length=5000)
    category: str = Field("other", pattern="^(critical|amenity|local|house_rules|other)$")


# ==================== Summary Stats ====================


class KnowledgeSummary(BaseModel):
    """Summary of knowledge for a property."""
    total_items: int = 0
    answered_items: int = 0
    unanswered_items: int = 0

    by_category: dict[str, int] = {}

    required_total: int = 0
    required_answered: int = 0
    can_activate: bool = False

    open_gaps: int = 0
    most_asked_gaps: list[KnowledgeGapResponse] = []
