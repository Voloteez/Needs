"""
Pydantic schemas for escalations.
"""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from models.escalation import EscalationReason, EscalationStatus


# ==================== Escalation Schemas ====================


class EscalationCreate(BaseModel):
    """Schema for creating an escalation (internal use)."""
    property_id: UUID
    guest_session_id: UUID | None = None
    trigger_message_id: UUID | None = None
    reason: EscalationReason


class EscalationUpdate(BaseModel):
    """Schema for updating an escalation."""
    status: EscalationStatus | None = None
    resolution_notes: str | None = Field(None, max_length=5000)


class EscalationResolve(BaseModel):
    """Schema for resolving an escalation with a response."""
    response_to_guest: str = Field(..., min_length=1, max_length=5000)
    save_as_knowledge: bool = False
    knowledge_question: str | None = Field(None, min_length=1, max_length=1000)


class EscalationResponse(BaseModel):
    """Schema for escalation in API responses."""
    id: UUID
    property_id: UUID
    guest_session_id: UUID | None = None
    trigger_message_id: UUID | None = None

    reason: str
    status: str

    resolution_message_id: UUID | None = None
    resolution_notes: str | None = None
    resolved_by: str | None = None
    resolved_at: datetime | None = None
    knowledge_item_created: bool = False

    created_at: datetime
    updated_at: datetime

    # Enriched fields (populated by service)
    property_name: str | None = None
    guest_name: str | None = None
    trigger_message_content: str | None = None

    class Config:
        from_attributes = True


class EscalationListItem(BaseModel):
    """Minimal escalation for list views."""
    id: UUID
    property_id: UUID
    reason: str
    status: str
    created_at: datetime

    # Enriched fields
    property_name: str | None = None
    guest_name: str | None = None
    trigger_message_content: str | None = None

    class Config:
        from_attributes = True


# ==================== Stats ====================


class EscalationStats(BaseModel):
    """Summary statistics for escalations."""
    pending: int = 0
    resolved: int = 0
    expired: int = 0
    total: int = 0

    avg_resolution_time_minutes: float | None = None
