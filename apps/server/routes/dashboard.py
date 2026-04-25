"""
Dashboard API Endpoint.

Provides aggregated dashboard data for the host console.
"""

from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from deps import CurrentHost, DbSession
from models.escalation import Escalation
from models.guest_session import GuestSession
from models.message import Message, MessageSender
from models.property import Property
from schemas.base import success_response

router = APIRouter(tags=["Dashboard"])


@router.get("/dashboard")
async def get_dashboard(
    current_host: CurrentHost,
    db: DbSession,
) -> dict[str, Any]:
    """
    Get dashboard data for the host.

    Returns:
    - stats: Summary statistics
    - properties: List of properties with booking info
    - pending_escalations: List of pending escalations
    """
    # Get all properties for this host
    properties_query = select(Property).where(
        and_(
            Property.host_id == current_host.id,
            Property.deleted_at.is_(None),
        )
    ).order_by(Property.created_at.desc())
    properties_result = await db.execute(properties_query)
    properties = properties_result.scalars().all()

    property_ids = [p.id for p in properties]
    total_properties = len(properties)
    active_properties = sum(1 for p in properties if p.is_enabled)

    # Get pending escalations count
    pending_escalations_query = select(func.count(Escalation.id)).where(
        and_(
            Escalation.property_id.in_(property_ids) if property_ids else False,
            Escalation.status == "pending",
        )
    )
    pending_escalations_result = await db.execute(pending_escalations_query)
    pending_escalations_count = pending_escalations_result.scalar() or 0

    # Get questions this month
    month_start = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    if property_ids:
        # Get session IDs for these properties
        session_ids_query = select(GuestSession.id).where(
            GuestSession.property_id.in_(property_ids)
        )
        session_result = await db.execute(session_ids_query)
        session_ids = [row[0] for row in session_result.fetchall()]

        if session_ids:
            questions_query = select(func.count(Message.id)).where(
                and_(
                    Message.guest_session_id.in_(session_ids),
                    Message.sender == MessageSender.GUEST,
                    Message.created_at >= month_start,
                )
            )
            questions_result = await db.execute(questions_query)
            total_questions_this_month = questions_result.scalar() or 0

            # AI confidence average
            ai_confidence_query = select(func.avg(Message.confidence)).where(
                and_(
                    Message.guest_session_id.in_(session_ids),
                    Message.sender == MessageSender.AI,
                    Message.confidence.isnot(None),
                )
            )
            ai_confidence_result = await db.execute(ai_confidence_query)
            avg_confidence = ai_confidence_result.scalar() or 0

            # AI resolution rate (AI messages / guest messages)
            ai_messages_query = select(func.count(Message.id)).where(
                and_(
                    Message.guest_session_id.in_(session_ids),
                    Message.sender == MessageSender.AI,
                )
            )
            ai_messages_result = await db.execute(ai_messages_query)
            ai_message_count = ai_messages_result.scalar() or 0

            guest_messages_query = select(func.count(Message.id)).where(
                and_(
                    Message.guest_session_id.in_(session_ids),
                    Message.sender == MessageSender.GUEST,
                )
            )
            guest_messages_result = await db.execute(guest_messages_query)
            guest_message_count = guest_messages_result.scalar() or 0

            ai_resolution_rate = 0.0
            if guest_message_count > 0:
                ai_resolution_rate = min(100, (ai_message_count / guest_message_count) * 100)
        else:
            total_questions_this_month = 0
            avg_confidence = 0
            ai_resolution_rate = 0
    else:
        total_questions_this_month = 0
        avg_confidence = 0
        ai_resolution_rate = 0

    # Build stats
    stats = {
        "total_properties": total_properties,
        "active_properties": active_properties,
        "pending_escalations": pending_escalations_count,
        "total_questions_this_month": total_questions_this_month,
        "ai_resolution_rate": round(ai_resolution_rate, 1),
        "average_confidence": round(float(avg_confidence), 1) if avg_confidence else 0,
    }

    # Build properties list
    properties_list = []
    for p in properties:
        properties_list.append({
            "id": str(p.id),
            "name": p.name,
            "display_name": p.display_name,
            "photo_url": p.photo_url,
            "photos": p.photos or [],
            "address_city": p.address_city,
            "address_country": p.address_country or "",
            "is_selected": p.is_selected,
            "status": p.status or "not_activated",
            "is_enabled": p.is_enabled,
            "knowledge_completeness": p.knowledge_completeness or 0,
            "total_questions": p.total_questions or 0,
            "guest_link_code": p.guest_link_code,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "current_booking": None,  # Would need booking integration
            "upcoming_booking": None,
            "has_active_guest": False,  # Would check active sessions
        })

    # Get pending escalations with details
    pending_escalations_list = []
    if property_ids:
        escalations_query = (
            select(Escalation)
            .join(Property, Escalation.property_id == Property.id)
            .where(
                and_(
                    Escalation.property_id.in_(property_ids),
                    Escalation.status == "pending",
                )
            )
            .order_by(Escalation.created_at.desc())
            .limit(10)
        )
        escalations_result = await db.execute(escalations_query)
        escalations = escalations_result.scalars().all()

        # Get property names mapping
        property_names = {p.id: p.name for p in properties}

        for e in escalations:
            pending_escalations_list.append({
                "id": str(e.id),
                "property_id": str(e.property_id),
                "property_name": property_names.get(e.property_id, "Unknown"),
                "guest_name": "Guest",  # Would need guest session lookup
                "reason": e.reason or "unknown",
                "status": e.status,
                "trigger_message_content": e.trigger_message_text or "",
                "created_at": e.created_at.isoformat() if e.created_at else None,
            })

    return success_response({
        "stats": stats,
        "properties": properties_list,
        "pending_escalations": pending_escalations_list,
    })
