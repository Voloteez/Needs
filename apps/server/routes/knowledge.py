"""
Knowledge API routes.

Handles:
- GET /api/properties/{id}/knowledge - List knowledge items
- POST /api/properties/{id}/knowledge - Create knowledge item
- GET /api/properties/{id}/knowledge/{item_id} - Get knowledge item
- PATCH /api/properties/{id}/knowledge/{item_id} - Update knowledge item
- DELETE /api/properties/{id}/knowledge/{item_id} - Delete knowledge item
- GET /api/properties/{id}/knowledge/summary - Get knowledge summary
- GET /api/properties/{id}/knowledge/gaps - List knowledge gaps
- POST /api/properties/{id}/knowledge/gaps/{gap_id}/resolve - Resolve a gap
"""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.exceptions import (
    PropertyNotFoundError as CorePropertyNotFoundError,
    KnowledgeItemNotFoundError as CoreKnowledgeItemNotFoundError,
    KnowledgeGapNotFoundError as CoreKnowledgeGapNotFoundError,
)
from deps import get_current_host
from models.host import Host
from routes.properties import get_property_service
from schemas.base import success_response
from schemas.knowledge import (
    KnowledgeItemCreate,
    KnowledgeItemUpdate,
    KnowledgeItemResponse,
    KnowledgeItemListItem,
    KnowledgeGapResponse,
    KnowledgeGapResolve,
    KnowledgeSummary,
)
from services.property import PropertyService, PropertyNotFoundError
from services.knowledge import (
    KnowledgeService,
    KnowledgeItemNotFoundError,
    KnowledgeGapNotFoundError,
)

router = APIRouter()


# ==================== Dependencies ====================


async def get_knowledge_service(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> KnowledgeService:
    """Dependency to get KnowledgeService instance."""
    return KnowledgeService(db)


async def verify_property_access(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> UUID:
    """Verify the host has access to the property."""
    try:
        await property_service.get_property(property_id, current_host.id)
        return property_id
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


# ==================== Knowledge Items Routes ====================


@router.get("/{property_id}/knowledge")
async def list_knowledge_items(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
    category: str | None = Query(None, pattern="^(critical|amenity|local|house_rules|other)$"),
    answered_only: bool = Query(False),
    required_only: bool = Query(False),
) -> dict[str, Any]:
    """
    List knowledge items for a property.

    Supports filtering by category, answered status, and required status.
    """
    items = await knowledge_service.get_knowledge_items(
        property_id,
        category=category,
        answered_only=answered_only,
        required_only=required_only,
    )
    item_dicts = [KnowledgeItemListItem.model_validate(item).model_dump() for item in items]
    return success_response(item_dicts, total=len(item_dicts))


@router.post("/{property_id}/knowledge", status_code=201)
async def create_knowledge_item(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    data: KnowledgeItemCreate,
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> dict[str, Any]:
    """
    Create a new knowledge item for a property.
    """
    item = await knowledge_service.create_knowledge_item(property_id, data)
    return success_response(KnowledgeItemResponse.model_validate(item).model_dump())


@router.get("/{property_id}/knowledge/summary")
async def get_knowledge_summary(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> dict[str, Any]:
    """
    Get a summary of knowledge for a property.

    Returns counts, category breakdown, and activation status.
    """
    summary = await knowledge_service.get_knowledge_summary(property_id)
    return success_response(summary.model_dump() if hasattr(summary, 'model_dump') else summary)


@router.get("/{property_id}/knowledge/{item_id}")
async def get_knowledge_item(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    item_id: UUID,
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> dict[str, Any]:
    """
    Get a specific knowledge item.
    """
    try:
        item = await knowledge_service.get_knowledge_item(item_id, property_id)
        return success_response(KnowledgeItemResponse.model_validate(item).model_dump())
    except KnowledgeItemNotFoundError:
        raise CoreKnowledgeItemNotFoundError(f"Knowledge item {item_id} not found")


@router.patch("/{property_id}/knowledge/{item_id}")
async def update_knowledge_item(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    item_id: UUID,
    data: KnowledgeItemUpdate,
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> dict[str, Any]:
    """
    Update a knowledge item.
    """
    try:
        item = await knowledge_service.update_knowledge_item(item_id, property_id, data)
        return success_response(KnowledgeItemResponse.model_validate(item).model_dump())
    except KnowledgeItemNotFoundError:
        raise CoreKnowledgeItemNotFoundError(f"Knowledge item {item_id} not found")


@router.delete("/{property_id}/knowledge/{item_id}", status_code=204)
async def delete_knowledge_item(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    item_id: UUID,
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> None:
    """
    Delete a knowledge item (soft delete).
    """
    try:
        await knowledge_service.delete_knowledge_item(item_id, property_id)
    except KnowledgeItemNotFoundError:
        raise CoreKnowledgeItemNotFoundError(f"Knowledge item {item_id} not found")


@router.post("/{property_id}/knowledge/generate")
async def generate_knowledge_items(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
    current_host: Annotated[Host, Depends(get_current_host)],
) -> dict[str, Any]:
    """
    AI-generate starter questions for a property.

    Uses Gemini to generate common guest questions based on property data.
    Per 04-architecture spec:
    Response (200): { data: { generated_count: number } }
    """
    try:
        prop = await property_service.get_property(property_id, current_host.id)
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")

    generated_count = await knowledge_service.generate_initial_questions(property_id, prop)
    return success_response({"generated_count": generated_count})


# ==================== Knowledge Gaps Routes ====================


@router.get("/{property_id}/knowledge/gaps")
async def list_knowledge_gaps(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
    resolved: bool | None = Query(None),
    limit: int = Query(50, ge=1, le=100),
) -> dict[str, Any]:
    """
    List knowledge gaps for a property.

    Knowledge gaps are questions the AI couldn't answer.
    Sorted by attempts (most asked first).
    """
    gaps = await knowledge_service.get_knowledge_gaps(
        property_id,
        resolved=resolved,
        limit=limit,
    )
    gap_dicts = [KnowledgeGapResponse.model_validate(gap).model_dump() for gap in gaps]
    return success_response(gap_dicts, total=len(gap_dicts))


@router.post("/{property_id}/knowledge/gaps/{gap_id}/resolve", status_code=201)
async def resolve_knowledge_gap(
    property_id: Annotated[UUID, Depends(verify_property_access)],
    gap_id: UUID,
    data: KnowledgeGapResolve,
    knowledge_service: Annotated[KnowledgeService, Depends(get_knowledge_service)],
) -> dict[str, Any]:
    """
    Resolve a knowledge gap by providing an answer.

    Creates a new knowledge item with the answer and marks the gap as resolved.
    """
    try:
        _, item = await knowledge_service.resolve_knowledge_gap(gap_id, property_id, data)
        return success_response(KnowledgeItemResponse.model_validate(item).model_dump())
    except KnowledgeGapNotFoundError:
        raise CoreKnowledgeGapNotFoundError(f"Knowledge gap {gap_id} not found")
