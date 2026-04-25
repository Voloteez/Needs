"""
Settings API Endpoints.

Per 04-architecture.md API contracts.
Host account settings and preferences.
"""

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel

from deps import CurrentHost, DbSession
from schemas.base import success_response

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("")
async def get_settings(
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get host settings.

    Returns:
    - notification_email: boolean
    - notification_push: boolean
    - default_confidence_threshold: number
    """
    return success_response({
        "notification_email": current_host.notification_email_emergency,
        "notification_push": True,  # TODO: Add to Host model if needed
        "default_confidence_threshold": 70,
    })


class SettingsUpdateRequest(BaseModel):
    """Request schema for updating settings."""
    notification_email: bool | None = None
    notification_push: bool | None = None
    default_confidence_threshold: int | None = None


@router.patch("")
async def update_settings(
    request: SettingsUpdateRequest,
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Update settings.

    Request: {
        notification_email?: boolean,
        notification_push?: boolean,
        default_confidence_threshold?: number
    }
    """
    # Update host settings
    if request.notification_email is not None:
        current_host.notification_email_emergency = request.notification_email

    # Note: notification_push and default_confidence_threshold would need
    # to be added to Host model via migration. For now, we acknowledge them.

    await db.commit()
    await db.refresh(current_host)

    return success_response({
        "notification_email": current_host.notification_email_emergency,
        "notification_push": True,  # Would need Host model column
        "default_confidence_threshold": 70,  # Per-property setting
    })


@router.get("/billing")
async def get_billing(
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get billing information.

    Returns current billing status and history.
    """
    # TODO: Implement billing info
    return success_response({
        "plan": "standard",
        "price_per_property": 19,
        "currency": "EUR",
        "billable_properties_this_month": 0,
        "estimated_charge": 0,
        "billing_history": [],
    })


@router.get("/account")
async def get_account(
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get account information.
    """
    return success_response({
        "id": str(current_host.id),
        "email": current_host.email,
        "name": current_host.name,
        "avatar_url": current_host.avatar_url,
        "language": current_host.language,
        "timezone": current_host.timezone,
        "created_at": current_host.created_at.isoformat(),
    })
