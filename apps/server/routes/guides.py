"""
Digital Guides API routes.

Handles:
- POST /api/guides - Create/update guide for a property
- GET /api/guides - Get guide by property_id
- GET /api/guides/access/{code} - Get guide by access code (public)
- PUT /api/guides/{id} - Update guide content
"""

import logging
import secrets
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.attributes import flag_modified

from core.database import get_db
from deps import get_current_host
from models.host import Host
from models.property import Property
from schemas.base import success_response

logger = logging.getLogger(__name__)

router = APIRouter()


# ==================== Request/Response Schemas ====================


class CreateGuideRequest(BaseModel):
    property_id: str
    content: dict
    template_id: str | None = "modern-essential"


class UpdateGuideRequest(BaseModel):
    content: dict


class GuideResponse(BaseModel):
    id: str
    property_id: str
    access_code: str
    content: dict
    created_at: str
    updated_at: str


# ==================== Routes ====================


@router.post("")
async def create_guide(
    body: CreateGuideRequest,
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    Create or update a digital guide for a property.

    Stores the guide content in the property's digital_guide field
    and generates an access code if not already set.
    """
    # Find property and verify ownership
    result = await db.execute(
        select(Property).where(
            Property.id == UUID(body.property_id),
            Property.host_id == current_host.id,
            Property.deleted_at.is_(None),
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found",
        )

    # Generate access code if not set
    if not prop.guest_link_code:
        prop.guest_link_code = secrets.token_urlsafe(8)

    # Store guide content
    prop.digital_guide = body.content
    # Explicitly flag the JSONB column as modified to ensure SQLAlchemy persists it
    flag_modified(prop, "digital_guide")

    # Update knowledge completeness based on guide content
    # Count filled sections in the guide - check for non-empty dicts
    guide_sections = ['welcome', 'checkIn', 'checkOut', 'essentials', 'houseManual', 'houseRules', 'emergency']
    filled_sections = 0
    for section in guide_sections:
        section_data = body.content.get(section)
        # Count as filled if the section exists and has any content
        if section_data and isinstance(section_data, dict) and len(section_data) > 0:
            filled_sections += 1

    prop.knowledge_completeness = int((filled_sections / len(guide_sections)) * 100)

    await db.commit()
    await db.refresh(prop)

    logger.info(
        "guide_created",
        extra={
            "property_id": str(prop.id),
            "host_id": str(current_host.id),
            "knowledge_completeness": prop.knowledge_completeness,
            "filled_sections": filled_sections,
            "total_sections": len(guide_sections),
            "access_code": prop.guest_link_code,
        },
    )

    return {
        "id": f"guide-{prop.id}",
        "property_id": str(prop.id),
        "access_code": prop.guest_link_code,
        "content": prop.digital_guide,
        "created_at": prop.created_at.isoformat(),
        "updated_at": prop.updated_at.isoformat(),
    }


@router.get("")
async def get_guide(
    property_id: Annotated[str, Query()],
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    Get digital guide by property ID.
    """
    result = await db.execute(
        select(Property).where(
            Property.id == UUID(property_id),
            Property.host_id == current_host.id,
            Property.deleted_at.is_(None),
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found",
        )

    if not prop.digital_guide:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No guide found for this property",
        )

    return {
        "id": f"guide-{prop.id}",
        "property_id": str(prop.id),
        "access_code": prop.guest_link_code or "",
        "content": prop.digital_guide,
        "created_at": prop.created_at.isoformat(),
        "updated_at": prop.updated_at.isoformat(),
    }


@router.get("/access/{access_code}")
async def get_guide_by_access_code(
    access_code: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    Get digital guide by access code (public endpoint for guests).
    """
    result = await db.execute(
        select(Property).where(
            Property.guest_link_code == access_code,
            Property.deleted_at.is_(None),
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Guide not found",
        )

    if not prop.digital_guide:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No guide configured",
        )

    return {
        "id": f"guide-{prop.id}",
        "property_id": str(prop.id),
        "access_code": access_code,
        "content": prop.digital_guide,
        "created_at": prop.created_at.isoformat(),
        "updated_at": prop.updated_at.isoformat(),
    }


@router.put("/{guide_id}")
async def update_guide(
    guide_id: str,
    body: UpdateGuideRequest,
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    Update guide content.

    guide_id format: "guide-{property_uuid}"
    """
    # Extract property ID from guide ID
    if not guide_id.startswith("guide-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid guide ID format",
        )

    property_id = guide_id.replace("guide-", "")

    result = await db.execute(
        select(Property).where(
            Property.id == UUID(property_id),
            Property.host_id == current_host.id,
            Property.deleted_at.is_(None),
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found",
        )

    # Merge update content with existing guide
    existing_guide = prop.digital_guide or {}
    existing_guide.update(body.content)
    prop.digital_guide = existing_guide
    # Explicitly flag the JSONB column as modified
    flag_modified(prop, "digital_guide")

    # Recalculate knowledge completeness
    guide_sections = ['welcome', 'checkIn', 'checkOut', 'essentials', 'houseManual', 'houseRules', 'emergency']
    filled_sections = sum(
        1 for section in guide_sections
        if prop.digital_guide.get(section) and isinstance(prop.digital_guide.get(section), dict) and len(prop.digital_guide.get(section)) > 0
    )
    prop.knowledge_completeness = int((filled_sections / len(guide_sections)) * 100)

    await db.commit()
    await db.refresh(prop)

    return {
        "id": guide_id,
        "property_id": str(prop.id),
        "access_code": prop.guest_link_code or "",
        "content": prop.digital_guide,
        "created_at": prop.created_at.isoformat(),
        "updated_at": prop.updated_at.isoformat(),
    }
