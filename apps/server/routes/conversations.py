"""
Conversations API Endpoints.

Per 04-architecture.md API contracts.
Host-facing conversation management (inbox).
"""

from datetime import datetime, timezone
from typing import Any, Literal
from uuid import UUID

from fastapi import APIRouter, Body, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import and_, func, select
from sqlalchemy.orm import selectinload

from deps import CurrentHost, DbSession
from models.booking import Booking
from models.escalation import Escalation
from models.guest_session import GuestSession
from models.knowledge_item import KnowledgeItem
from models.message import Message, MessageSender
from models.property import Property
from schemas.base import success_response

router = APIRouter(prefix="/conversations", tags=["conversations"])


class SendMessageRequest(BaseModel):
    """Request body for sending a message."""
    message: str
    resolve_escalation: bool = False
    save_to_knowledge: bool = False
    knowledge_question: str | None = None


@router.get("")
async def list_conversations(
    current_host: CurrentHost,
    db: DbSession,
    property_id: UUID | None = Query(None),
    status_filter: Literal["active", "escalated", "closed"] | None = Query(None, alias="status"),
) -> dict[str, Any]:
    """
    List conversations.

    Query: { property_id?: string, status?: "active" | "escalated" | "closed" }

    Returns list of conversations with:
    - id, guest_name, property_name, last_message, last_message_at
    - unread_count, has_escalation, status
    """
    # Get host's properties
    property_filter = Property.host_id == current_host.id
    if property_id:
        property_filter = and_(property_filter, Property.id == property_id)

    property_ids_query = select(Property.id).where(property_filter)
    property_result = await db.execute(property_ids_query)
    property_ids = [row[0] for row in property_result.fetchall()]

    if not property_ids:
        return success_response([])

    # Build session query with filters
    session_query = (
        select(
            GuestSession,
            Property.name.label("property_name"),
            Booking.guest_name,
            Booking.check_in_date,
            Booking.check_out_date,
        )
        .join(Property, GuestSession.property_id == Property.id)
        .join(Booking, GuestSession.booking_id == Booking.id)
        .where(GuestSession.property_id.in_(property_ids))
    )

    # Apply status filter
    if status_filter == "active":
        session_query = session_query.where(GuestSession.status == "active")
    elif status_filter == "closed":
        session_query = session_query.where(
            GuestSession.status.in_(["ended", "expired"])
        )
    # "escalated" handled below

    session_query = session_query.order_by(GuestSession.updated_at.desc())

    session_result = await db.execute(session_query)
    sessions = session_result.fetchall()

    conversations = []
    for row in sessions:
        session = row[0]
        property_name = row[1]
        guest_name = row[2]
        check_in = row[3]
        check_out = row[4]

        # Get last message
        last_message_query = (
            select(Message)
            .where(Message.guest_session_id == session.id)
            .order_by(Message.created_at.desc())
            .limit(1)
        )
        last_message_result = await db.execute(last_message_query)
        last_message = last_message_result.scalar_one_or_none()

        # Get unread count (guest messages after last host message)
        unread_count = 0
        if last_message and last_message.sender != MessageSender.HOST:
            # Count guest messages since last host message
            last_host_message_query = (
                select(Message.created_at)
                .where(
                    and_(
                        Message.guest_session_id == session.id,
                        Message.sender == MessageSender.HOST,
                    )
                )
                .order_by(Message.created_at.desc())
                .limit(1)
            )
            last_host_result = await db.execute(last_host_message_query)
            last_host_at = last_host_result.scalar_one_or_none()

            if last_host_at:
                unread_query = select(func.count(Message.id)).where(
                    and_(
                        Message.guest_session_id == session.id,
                        Message.sender == MessageSender.GUEST,
                        Message.created_at > last_host_at,
                    )
                )
            else:
                unread_query = select(func.count(Message.id)).where(
                    and_(
                        Message.guest_session_id == session.id,
                        Message.sender == MessageSender.GUEST,
                    )
                )
            unread_result = await db.execute(unread_query)
            unread_count = unread_result.scalar() or 0

        # Check for active escalation
        escalation_query = select(Escalation).where(
            and_(
                Escalation.guest_session_id == session.id,
                Escalation.status == "pending",
            )
        )
        escalation_result = await db.execute(escalation_query)
        has_escalation = escalation_result.scalar_one_or_none() is not None

        # Skip if filtering for escalated but no escalation
        if status_filter == "escalated" and not has_escalation:
            continue

        # Determine conversation status
        conv_status = "active"
        if session.status in ["ended", "expired"]:
            conv_status = "closed"
        elif has_escalation:
            conv_status = "escalated"

        conversations.append({
            "id": str(session.id),
            "guest_name": guest_name,
            "property_name": property_name,
            "property_id": str(session.property_id),
            "check_in": str(check_in),
            "check_out": str(check_out),
            "last_message": last_message.content[:100] if last_message else None,
            "last_message_at": last_message.created_at.isoformat() if last_message else None,
            "unread_count": unread_count,
            "has_escalation": has_escalation,
            "status": conv_status,
        })

    return success_response(conversations)


@router.get("/{conversation_id}")
async def get_conversation(
    conversation_id: UUID,
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get conversation with messages.

    Returns:
    - guest: { name, phone, check_in, check_out }
    - property: { id, name }
    - messages: [{ id, role, content, confidence, created_at }]
    - escalation: { id, status, trigger_message, created_at } | null
    """
    # Get session with property (tenant isolation)
    session_query = (
        select(GuestSession)
        .join(Property, GuestSession.property_id == Property.id)
        .where(
            and_(
                GuestSession.id == conversation_id,
                Property.host_id == current_host.id,
            )
        )
    )
    session_result = await db.execute(session_query)
    session = session_result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    # Get property
    property_query = select(Property).where(Property.id == session.property_id)
    property_result = await db.execute(property_query)
    property_obj = property_result.scalar_one()

    # Get booking
    booking_query = select(Booking).where(Booking.id == session.booking_id)
    booking_result = await db.execute(booking_query)
    booking = booking_result.scalar_one()

    # Get messages
    messages_query = (
        select(Message)
        .where(Message.guest_session_id == session.id)
        .order_by(Message.created_at.asc())
    )
    messages_result = await db.execute(messages_query)
    messages = messages_result.scalars().all()

    # Get active escalation
    escalation_query = select(Escalation).where(
        and_(
            Escalation.guest_session_id == session.id,
            Escalation.status == "pending",
        )
    )
    escalation_result = await db.execute(escalation_query)
    escalation = escalation_result.scalar_one_or_none()

    # Map sender to role
    def map_sender_to_role(sender: str) -> str:
        if sender == MessageSender.GUEST:
            return "guest"
        elif sender == MessageSender.AI:
            return "assistant"
        elif sender == MessageSender.HOST:
            return "host"
        else:
            return "system"

    return success_response({
        "guest": {
            "name": booking.guest_name,
            "phone": booking.guest_phone,
            "email": booking.guest_email,
            "check_in": str(booking.check_in_date),
            "check_out": str(booking.check_out_date),
        },
        "property": {
            "id": str(property_obj.id),
            "name": property_obj.name,
        },
        "messages": [
            {
                "id": str(msg.id),
                "role": map_sender_to_role(msg.sender),
                "content": msg.content,
                "confidence": msg.confidence,
                "created_at": msg.created_at.isoformat(),
            }
            for msg in messages
        ],
        "escalation": {
            "id": str(escalation.id),
            "status": escalation.status,
            "reason": escalation.reason,
            "trigger_message": escalation.trigger_message_text or (escalation.trigger_message.content if escalation.trigger_message else None),
            "created_at": escalation.created_at.isoformat(),
        } if escalation else None,
    })


@router.post("/{conversation_id}/messages")
async def send_message(
    conversation_id: UUID,
    current_host: CurrentHost,
    db: DbSession,
    request: SendMessageRequest = Body(...),
) -> dict[str, Any]:
    """
    Send message as host.

    Request: {
        message: string,
        resolve_escalation?: boolean,
        save_to_knowledge?: boolean,
        knowledge_question?: string
    }

    IMPORTANT: When sending, also sync to Hospitable to send to guest's OTA inbox.
    """
    # Get session with property (tenant isolation)
    session_query = (
        select(GuestSession)
        .join(Property, GuestSession.property_id == Property.id)
        .where(
            and_(
                GuestSession.id == conversation_id,
                Property.host_id == current_host.id,
            )
        )
    )
    session_result = await db.execute(session_query)
    session = session_result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    # Create host message
    message = Message(
        guest_session_id=session.id,
        sender=MessageSender.HOST,
        content=request.message,
    )
    db.add(message)

    # Resolve escalation if requested
    escalation_resolved = False
    if request.resolve_escalation:
        escalation_query = select(Escalation).where(
            and_(
                Escalation.guest_session_id == session.id,
                Escalation.status == "pending",
            )
        )
        escalation_result = await db.execute(escalation_query)
        escalation = escalation_result.scalar_one_or_none()

        if escalation:
            escalation.status = "resolved"
            escalation.resolved_at = datetime.now(timezone.utc)
            escalation.resolved_by = "host"
            escalation.resolution = request.message
            escalation_resolved = True

    # Save to knowledge base if requested
    knowledge_item_created = False
    if request.save_to_knowledge and request.knowledge_question:
        # Get property for knowledge item
        property_query = select(Property).where(Property.id == session.property_id)
        property_result = await db.execute(property_query)
        property_obj = property_result.scalar_one()

        knowledge_item = KnowledgeItem(
            property_id=property_obj.id,
            question=request.knowledge_question,
            answer=request.message,
            category="general",  # Could be improved with classification
            is_required=False,
            source="host_response",
        )
        db.add(knowledge_item)
        knowledge_item_created = True

    await db.commit()
    await db.refresh(message)

    # Sync to Hospitable to send to guest's OTA inbox
    # Per 04-architecture spec: when host replies, also send via Hospitable
    try:
        from services.auth import AuthService
        from integrations.hospitable import get_hospitable_client

        # Fetch property and booking for Hospitable sync
        property_query = select(Property).where(Property.id == session.property_id)
        property_result = await db.execute(property_query)
        property_obj = property_result.scalar_one_or_none()

        booking_query = select(Booking).where(Booking.id == session.booking_id)
        booking_result = await db.execute(booking_query)
        booking = booking_result.scalar_one_or_none()

        if property_obj and booking and booking.hospitable_booking_id:
            auth_service = AuthService(db)
            access_token = await auth_service.get_hospitable_access_token(property_obj.host_id)
            if access_token:
                client = get_hospitable_client(access_token)
                await client.send_message(
                    reservation_id=booking.hospitable_booking_id,
                    body=request.message,
                )
    except Exception:
        # Non-blocking: log but don't fail the response
        import logging
        logging.getLogger(__name__).warning(
            "Failed to sync message to Hospitable",
            exc_info=True,
        )

    return success_response({
        "message_id": str(message.id),
        "escalation_resolved": escalation_resolved,
        "knowledge_item_created": knowledge_item_created,
    })


@router.post("/{conversation_id}/read")
async def mark_as_read(
    conversation_id: UUID,
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Mark conversation as read.

    This is used to track which messages the host has seen.
    For now, we track this by updating the session's updated_at.
    """
    # Get session with property (tenant isolation)
    session_query = (
        select(GuestSession)
        .join(Property, GuestSession.property_id == Property.id)
        .where(
            and_(
                GuestSession.id == conversation_id,
                Property.host_id == current_host.id,
            )
        )
    )
    session_result = await db.execute(session_query)
    session = session_result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    # Update session to mark as read
    # In a more complete implementation, we might track read status per message
    session.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return success_response({
        "success": True,
    })


@router.get("/{conversation_id}/escalation")
async def get_escalation(
    conversation_id: UUID,
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get escalation details for a conversation.
    """
    # Get session with property (tenant isolation)
    session_query = (
        select(GuestSession)
        .join(Property, GuestSession.property_id == Property.id)
        .where(
            and_(
                GuestSession.id == conversation_id,
                Property.host_id == current_host.id,
            )
        )
    )
    session_result = await db.execute(session_query)
    session = session_result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )

    # Get escalation
    escalation_query = select(Escalation).where(
        Escalation.guest_session_id == session.id
    ).order_by(Escalation.created_at.desc())
    escalation_result = await db.execute(escalation_query)
    escalation = escalation_result.scalar_one_or_none()

    if not escalation:
        return success_response(None)

    return success_response({
        "id": str(escalation.id),
        "status": escalation.status,
        "reason": escalation.reason,
        "trigger_message": escalation.trigger_message_text or (escalation.trigger_message.content if escalation.trigger_message else None),
        "ai_response": escalation.ai_response,
        "confidence": escalation.confidence,
        "created_at": escalation.created_at.isoformat(),
        "resolved_at": escalation.resolved_at.isoformat() if escalation.resolved_at else None,
        "resolved_by": escalation.resolved_by,
        "resolution": escalation.resolution,
    })
