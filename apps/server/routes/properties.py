"""
Properties API routes.

Handles:
- GET /api/properties - List host's properties
- GET /api/properties/{id} - Get property details
- PATCH /api/properties/{id} - Update property settings
- GET /api/properties/{id}/stats - Get property knowledge stats
- POST /api/properties/{id}/toggle-selection - Toggle property selection
- POST /api/properties/{id}/toggle-enabled - Toggle property enabled state
- POST /api/properties/sync - Sync properties from Hospitable
- POST /api/properties/connect-hospitable - OAuth code exchange + property sync
- POST /api/properties/import-airbnb - Scrape an Airbnb listing
"""

import logging
import re
from datetime import datetime, timezone
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from core.exceptions import (
    PropertyNotFoundError as CorePropertyNotFoundError,
    ValidationError,
    ExternalServiceError,
    HospitableAPIError as CoreHospitableAPIError,
)
from deps import get_current_host
from models.host import Host
from schemas.base import success_response
from schemas.property import (
    PropertyResponse,
    PropertyListItem,
    PropertyCreate,
    PropertyUpdate,
    PropertyStats,
    GuideSectionInfo,
)
from sqlalchemy import select, func
from models.recommendation import Recommendation
from services.airbnb_scraper import scrape_airbnb_listing
from services.auth import AuthService
from services.property import PropertyService, PropertyNotFoundError
from integrations.hospitable import get_hospitable_client, HospitableAPIError

logger = logging.getLogger(__name__)

router = APIRouter()


# ==================== Dependencies ====================


async def get_property_service(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PropertyService:
    """Dependency to get PropertyService instance."""
    return PropertyService(db)


# ==================== Routes ====================


@router.get("")
async def list_properties(
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    List all properties for the authenticated host.

    Returns a minimal view of each property for list displays,
    including guide status and sections for the dashboard.
    """
    properties = await property_service.get_properties(current_host.id)

    # Query recommendation counts per property (for Local Guide status)
    property_ids = [p.id for p in properties]
    rec_counts: dict[str, int] = {}
    if property_ids:
        rec_result = await db.execute(
            select(
                Recommendation.property_id,
                func.count(Recommendation.id),
            )
            .where(Recommendation.property_id.in_(property_ids))
            .where(Recommendation.deleted_at.is_(None))
            .group_by(Recommendation.property_id)
        )
        for pid, count in rec_result.all():
            rec_counts[str(pid)] = count

    # Guide section definitions
    GUIDE_SECTIONS = [
        ('welcome', 'Welcome', 'wave'),
        ('checkIn', 'Check-in', 'key'),
        ('essentials', 'WiFi & Essentials', 'wifi'),
        ('houseManual', 'House Manual', 'book'),
        ('houseRules', 'House Rules', 'clipboard'),
        ('checkOut', 'Check-out', 'door'),
        ('emergency', 'Emergency', 'phone'),
        ('local', 'Local Guide', 'map'),
    ]

    items = []
    for p in properties:
        base = PropertyListItem.model_validate(p).model_dump()

        # Compute guide status and sections from digital_guide
        digital_guide = p.digital_guide or {}
        has_guide = bool(digital_guide)

        # Build guide sections with content status
        guide_sections = []
        filled_count = 0
        for section_id, label, icon in GUIDE_SECTIONS:
            if section_id == 'local':
                # Local Guide content comes from recommendations table, not digital_guide
                has_content = rec_counts.get(str(p.id), 0) > 0
            else:
                section_data = digital_guide.get(section_id)
                has_content = bool(section_data and isinstance(section_data, dict) and len(section_data) > 0)
            if has_content:
                filled_count += 1
            guide_sections.append({
                'section_id': section_id,
                'label': label,
                'icon': icon,
                'has_content': has_content,
            })

        # Determine guide status
        if not has_guide:
            guide_status = 'empty'
        elif filled_count >= len(GUIDE_SECTIONS) - 1:  # Almost complete = published
            guide_status = 'published'
        else:
            guide_status = 'draft'

        # Guide completeness percentage
        guide_completeness = int((filled_count / len(GUIDE_SECTIONS)) * 100) if GUIDE_SECTIONS else 0

        # Override computed fields
        base['guide_status'] = guide_status
        base['guide_completeness'] = guide_completeness
        base['guide_sections'] = guide_sections

        items.append(base)

    return success_response(items, total=len(items))


@router.post("")
async def create_property(
    body: PropertyCreate,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Create a new property.

    Used by the onboarding flow when hosts create properties manually
    (without Hospitable sync).
    """
    new_property = await property_service.create_property(current_host.id, body)

    logger.info(
        "property_created",
        extra={
            "property_id": str(new_property.id),
            "host_id": str(current_host.id),
            "name": new_property.name,
        },
    )

    return success_response(PropertyResponse.model_validate(new_property).model_dump())


@router.post("/sync")
async def sync_properties_from_hospitable(
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Sync properties from Hospitable Connect API.

    Fetches all properties from the host's connected Hospitable account
    and creates/updates them in our database.
    """
    auth_service = AuthService(db)
    access_token = await auth_service.get_hospitable_access_token(current_host.id)

    if not access_token:
        raise ValidationError("No Hospitable account connected. Please connect via OAuth first.")

    try:
        # Fetch properties from Hospitable API
        client = get_hospitable_client(access_token)
        hospitable_properties = await client.get_properties()

        # Sync using service method (single source of truth)
        synced, created_count, updated_count = await property_service.sync_from_hospitable(
            host_id=current_host.id,
            hospitable_properties=hospitable_properties,
        )

        logger.info(
            "hospitable_sync_complete",
            extra={
                "host_id": str(current_host.id),
                "created": created_count,
                "updated": updated_count,
                "total": len(synced),
            },
        )

        items = [PropertyListItem.model_validate(p).model_dump() for p in synced]
        return success_response(
            items,
            created=created_count,
            updated=updated_count,
            total=len(synced),
        )

    except HospitableAPIError as e:
        logger.error(
            "hospitable_sync_failed",
            extra={"host_id": str(current_host.id), "error": str(e)},
        )
        raise CoreHospitableAPIError(f"Failed to sync from Hospitable: {e}")


class HospitableConnectRequest(BaseModel):
    code: str


@router.post("/connect-hospitable")
async def connect_hospitable(
    body: HospitableConnectRequest,
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Connect Hospitable account and import properties.

    Exchanges the OAuth authorization code for Hospitable tokens,
    stores them for the authenticated host, then syncs properties.
    Used from the onboarding/add-property flow.
    """
    auth_service = AuthService(db)

    try:
        # Exchange code for Hospitable tokens
        from integrations.hospitable import hospitable_client as hosp_client
        token_response = await hosp_client.exchange_code(body.code)

        # Store the tokens for this host
        await auth_service._store_hospitable_tokens(
            host_id=current_host.id,
            token_response=token_response,
        )
        await db.commit()

        # Fetch properties from Hospitable API
        client = get_hospitable_client(token_response.access_token)
        hospitable_properties = await client.get_properties()

        # Sync using service method (single source of truth)
        synced, created_count, updated_count = await property_service.sync_from_hospitable(
            host_id=current_host.id,
            hospitable_properties=hospitable_properties,
        )

        logger.info(
            "hospitable_connect_complete",
            extra={
                "host_id": str(current_host.id),
                "created": created_count,
                "updated": updated_count,
                "total": len(synced),
            },
        )

        items = [PropertyListItem.model_validate(p).model_dump() for p in synced]
        return success_response(
            items,
            created=created_count,
            updated=updated_count,
            total=len(synced),
        )

    except HospitableAPIError as e:
        logger.error(
            "hospitable_connect_failed",
            extra={"host_id": str(current_host.id), "error": str(e)},
        )
        raise CoreHospitableAPIError(f"Failed to connect Hospitable: {e}")


class AirbnbImportRequest(BaseModel):
    url: str


@router.post("/import-airbnb")
async def import_from_airbnb(
    body: AirbnbImportRequest,
) -> dict[str, Any]:
    """
    Scrape an Airbnb listing and return structured property data.

    No authentication required — used during onboarding before the host
    has created any properties. The scraping uses TLS fingerprint
    impersonation to fetch listing data from Airbnb.
    """
    url = body.url.strip()

    # Validate URL format
    if not re.search(r'airbnb\.[a-z.]+/rooms/\d+', url):
        raise ValidationError("Invalid Airbnb URL. Expected format: airbnb.com/rooms/12345")

    logger.info("airbnb_import_start", extra={"url": url})

    result = await scrape_airbnb_listing(url)

    if "error" in result:
        logger.warning("airbnb_import_failed", extra={"url": url, "error": result["error"]})
        raise ExternalServiceError(result["error"])

    return result


@router.get("/{property_id}")
async def get_property(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Get details for a specific property.

    Returns full property information including AI settings and metrics.
    """
    try:
        property = await property_service.get_property(property_id, current_host.id)
        return success_response(PropertyResponse.model_validate(property).model_dump())
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


@router.patch("/{property_id}")
async def update_property(
    property_id: UUID,
    update_data: PropertyUpdate,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Update property settings.

    Allows updating display name, AI settings, check-in/out instructions,
    and selection/enabled status.
    """
    try:
        property = await property_service.update_property(
            property_id, current_host.id, update_data
        )
        return success_response(PropertyResponse.model_validate(property).model_dump())
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


@router.get("/{property_id}/stats")
async def get_property_stats(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Get knowledge statistics for a property.

    Returns counts of knowledge items, answered items, gaps, and activation status.
    """
    try:
        stats = await property_service.get_property_stats(property_id, current_host.id)
        return success_response(stats.model_dump() if hasattr(stats, 'model_dump') else stats)
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


@router.post("/{property_id}/activate")
async def activate_property(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Activate property for guests.

    Verifies all required knowledge items are answered before activating.
    Generates a guest_link_code if not already set.

    Per 04-architecture spec:
    Response (200): { data: { status: "active", guest_link_code: string } }
    Response (400): Missing required knowledge items
    """
    try:
        result = await property_service.activate_property(property_id, current_host.id)
        return success_response(result)
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")
    except ValueError as e:
        raise ValidationError(str(e))


@router.delete("/{property_id}")
async def delete_property(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Soft-delete a property.

    Sets deleted_at timestamp so the property no longer appears in queries.
    """
    try:
        await property_service.delete_property(property_id, current_host.id)
        return success_response({"deleted": True})
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


@router.post("/{property_id}/toggle-selection")
async def toggle_property_selection(
    property_id: UUID,
    is_selected: bool,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Toggle whether a property is selected for NEEDS.

    When selected, the property will be enabled for guest chat if all
    required knowledge items are answered.
    """
    try:
        property = await property_service.toggle_selection(
            property_id, current_host.id, is_selected
        )
        return success_response(PropertyResponse.model_validate(property).model_dump())
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")


@router.post("/{property_id}/toggle-enabled")
async def toggle_property_enabled(
    property_id: UUID,
    is_enabled: bool,
    current_host: Annotated[Host, Depends(get_current_host)],
    property_service: Annotated[PropertyService, Depends(get_property_service)],
) -> dict[str, Any]:
    """
    Toggle whether a property is temporarily enabled/disabled.

    Use this to temporarily disable guest chat without removing the property
    from NEEDS (e.g., during renovation).
    """
    try:
        property = await property_service.toggle_enabled(
            property_id, current_host.id, is_enabled
        )
        return success_response(PropertyResponse.model_validate(property).model_dump())
    except PropertyNotFoundError:
        raise CorePropertyNotFoundError(f"Property {property_id} not found")
