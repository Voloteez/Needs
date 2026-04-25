"""
Escalation API routes.

Handles:
- GET /api/escalations - List escalations
- GET /api/escalations/stats - Get escalation statistics
- GET /api/escalations/{id} - Get escalation details
- POST /api/escalations/{id}/resolve - Resolve an escalation
"""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from deps import get_current_host
from models.host import Host
from schemas.base import success_response
from schemas.escalation import (
    EscalationResponse,
    EscalationListItem,
    EscalationResolve,
    EscalationStats,
)
from services.escalation import (
    EscalationService,
    EscalationNotFoundError,
)
from models.escalation import EscalationStatus

router = APIRouter()


# ==================== Dependencies ====================


async def get_escalation_service(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> EscalationService:
    """Dependency to get EscalationService instance."""
    return EscalationService(db)


# ==================== Escalation Routes ====================


@router.get("")
async def list_escalations(
    current_host: Annotated[Host, Depends(get_current_host)],
    escalation_service: Annotated[EscalationService, Depends(get_escalation_service)],
    status_filter: EscalationStatus | None = Query(None, alias="status"),
    property_id: UUID | None = Query(None),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
) -> dict[str, Any]:
    """
    List escalations for the current host.

    Supports filtering by status and property.
    """
    escalations = await escalation_service.get_escalations(
        host_id=current_host.id,
        status=status_filter,
        property_id=property_id,
        limit=limit,
        offset=offset,
    )

    # Enrich and return
    result = []
    for escalation in escalations:
        enriched = escalation_service.enrich_escalation(escalation)
        item = EscalationListItem(
            id=escalation.id,
            property_id=escalation.property_id,
            reason=escalation.reason,
            status=escalation.status,
            created_at=escalation.created_at,
            **enriched,
        )
        result.append(item.model_dump())

    return success_response(result, total=len(result))


@router.get("/stats")
async def get_escalation_stats(
    current_host: Annotated[Host, Depends(get_current_host)],
    escalation_service: Annotated[EscalationService, Depends(get_escalation_service)],
    property_id: UUID | None = Query(None),
) -> dict[str, Any]:
    """
    Get escalation statistics for the current host.

    Returns counts by status and average resolution time.
    """
    stats = await escalation_service.get_escalation_stats(
        host_id=current_host.id,
        property_id=property_id,
    )
    return success_response(stats.model_dump() if hasattr(stats, 'model_dump') else stats)


@router.get("/{escalation_id}")
async def get_escalation(
    escalation_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    escalation_service: Annotated[EscalationService, Depends(get_escalation_service)],
) -> dict[str, Any]:
    """
    Get details of a specific escalation.

    Includes related property, guest session, and messages.
    """
    try:
        escalation = await escalation_service.get_escalation(
            escalation_id=escalation_id,
            host_id=current_host.id,
        )

        enriched = escalation_service.enrich_escalation(escalation)
        response = EscalationResponse(
            id=escalation.id,
            property_id=escalation.property_id,
            guest_session_id=escalation.guest_session_id,
            trigger_message_id=escalation.trigger_message_id,
            reason=escalation.reason,
            status=escalation.status,
            resolution_message_id=escalation.resolution_message_id,
            resolution_notes=escalation.resolution_notes,
            resolved_by=escalation.resolved_by,
            resolved_at=escalation.resolved_at,
            knowledge_item_created=escalation.knowledge_item_created,
            created_at=escalation.created_at,
            updated_at=escalation.updated_at,
            **enriched,
        )
        return success_response(response.model_dump())

    except EscalationNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        ) from e


@router.post("/{escalation_id}/resolve")
async def resolve_escalation(
    escalation_id: UUID,
    data: EscalationResolve,
    current_host: Annotated[Host, Depends(get_current_host)],
    escalation_service: Annotated[EscalationService, Depends(get_escalation_service)],
) -> dict[str, Any]:
    """
    Resolve an escalation with a response.

    Sends the response to the guest and optionally saves as a knowledge item.
    """
    try:
        escalation = await escalation_service.resolve_escalation(
            escalation_id=escalation_id,
            host_id=current_host.id,
            data=data,
        )

        enriched = escalation_service.enrich_escalation(escalation)
        response = EscalationResponse(
            id=escalation.id,
            property_id=escalation.property_id,
            guest_session_id=escalation.guest_session_id,
            trigger_message_id=escalation.trigger_message_id,
            reason=escalation.reason,
            status=escalation.status,
            resolution_message_id=escalation.resolution_message_id,
            resolution_notes=escalation.resolution_notes,
            resolved_by=escalation.resolved_by,
            resolved_at=escalation.resolved_at,
            knowledge_item_created=escalation.knowledge_item_created,
            created_at=escalation.created_at,
            updated_at=escalation.updated_at,
            **enriched,
        )
        return success_response(response.model_dump())

    except EscalationNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        ) from e
