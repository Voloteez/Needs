"""
Guest Chat API routes (LEGACY).

DEPRECATED: These endpoints use mock AI via ChatService.
Use the new endpoints in routes/guest.py instead:
- POST /v1/guest/chat - Uses real Gemini AI
- GET /v1/guest/messages - Get message history

This module is kept for backwards compatibility but should be migrated.

Legacy endpoints:
- GET /v1/guest/{access_code}/context - Get chat context
- GET /v1/guest/{access_code}/messages - Get message history
- POST /v1/guest/{access_code}/messages - Send a message (MOCK AI)
"""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import get_db
from models.guest_session import GuestSession
from schemas.base import success_response
from schemas.chat import (
    ChatHistoryResponse,
    ChatResponse,
    GuestContextResponse,
    GuestPropertyInfo,
    GuestSessionInfo,
    MessageCreate,
    MessageResponse,
)
from services.chat import (
    ChatService,
    SessionExpiredError,
    SessionNotFoundError,
)

router = APIRouter()


# ==================== Dependencies ====================


async def get_chat_service(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ChatService:
    """Dependency to get ChatService instance."""
    return ChatService(db)


async def get_guest_session(
    access_code: str,
    chat_service: Annotated[ChatService, Depends(get_chat_service)],
) -> GuestSession:
    """
    Dependency to validate and get guest session from access code.
    """
    try:
        return await chat_service.get_session_by_access_code(access_code)
    except SessionNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid access code",
        )
    except SessionExpiredError:
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Session has expired",
        )


# ==================== Routes ====================


@router.get("/{access_code}/context")
async def get_chat_context(
    session: Annotated[GuestSession, Depends(get_guest_session)],
) -> dict[str, Any]:
    """
    Get the chat context for a guest session.

    Returns property info, session details, and booking info.
    """
    property = session.parent_property
    booking = session.booking

    response = GuestContextResponse(
        session=GuestSessionInfo(
            id=session.id,
            status=session.status,
            expires_at=session.expires_at,
            created_at=session.created_at,
        ),
        property=GuestPropertyInfo(
            id=property.id,  # type: ignore[arg-type]
            name=property.name,
            display_name=property.display_name,
            photo_url=property.photo_url,
            address_city=property.address_city,
            address_country=property.address_country,
            check_in_time=str(property.check_in_time) if property.check_in_time else None,
            check_out_time=str(property.check_out_time) if property.check_out_time else None,
        ),
        guest_name=booking.guest_name,
        check_in_date=str(booking.check_in_date),
        check_out_date=str(booking.check_out_date),
    )
    return success_response(response.model_dump())


@router.get("/{access_code}/messages")
async def get_messages(
    session: Annotated[GuestSession, Depends(get_guest_session)],
    chat_service: Annotated[ChatService, Depends(get_chat_service)],
    limit: int = Query(50, ge=1, le=100),
    before: UUID | None = Query(None),
) -> dict[str, Any]:
    """
    Get message history for the guest session.

    Supports pagination using the `before` parameter.
    """
    messages = await chat_service.get_messages(
        session_id=session.id,
        limit=limit + 1,  # Get one extra to check if there are more
        before_id=before,
    )

    has_more = len(messages) > limit
    if has_more:
        messages = messages[1:]  # Remove the extra

    response = ChatHistoryResponse(
        messages=[MessageResponse.model_validate(m) for m in messages],
        has_more=has_more,
    )
    return success_response(response.model_dump())


@router.post("/{access_code}/messages")
async def send_message(
    session: Annotated[GuestSession, Depends(get_guest_session)],
    message: MessageCreate,
    chat_service: Annotated[ChatService, Depends(get_chat_service)],
) -> dict[str, Any]:
    """
    Send a message and get an AI response.

    The AI will search the property's knowledge base to answer
    the guest's question.
    """
    guest_message, ai_message = await chat_service.send_message(session, message)

    response = ChatResponse(
        user_message=MessageResponse.model_validate(guest_message),
        ai_message=MessageResponse.model_validate(ai_message) if ai_message else None,
    )
    return success_response(response.model_dump())
