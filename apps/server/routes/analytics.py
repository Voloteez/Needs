"""
Analytics API Endpoints.

Per 04-architecture.md API contracts.
Dashboard stats and performance metrics.
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Literal
from uuid import UUID

from fastapi import APIRouter, Query
from sqlalchemy import and_, case, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from deps import CurrentHost, DbSession
from models.escalation import Escalation
from models.guest_session import GuestSession
from models.knowledge_gap import KnowledgeGap
from models.knowledge_item import KnowledgeItem
from models.message import Message, MessageSender
from models.property import Property
from schemas.base import success_response

router = APIRouter(prefix="/analytics", tags=["analytics"])


def get_period_start(period: str) -> datetime:
    """Get start datetime for a period."""
    now = datetime.now(timezone.utc)
    if period == "7d":
        return now - timedelta(days=7)
    elif period == "30d":
        return now - timedelta(days=30)
    else:  # 90d
        return now - timedelta(days=90)


@router.get("/overview")
async def get_overview(
    current_host: CurrentHost,
    db: DbSession,
    property_id: UUID | None = Query(None),
    period: Literal["7d", "30d", "90d"] = Query("30d"),
) -> dict[str, Any]:
    """
    Dashboard stats.

    Query: { property_id?: string, period?: "7d" | "30d" | "90d" }

    Returns:
    - total_conversations: number
    - ai_handled_percent: number
    - escalation_rate: number
    - avg_confidence: number
    - avg_response_time_seconds: number
    - top_questions: [{ question, count }]
    - knowledge_gaps: [{ question, count }]
    """
    period_start = get_period_start(period)

    # Build property filter
    property_filter = Property.host_id == current_host.id
    if property_id:
        property_filter = and_(property_filter, Property.id == property_id)

    # Get property IDs for this host
    property_ids_query = select(Property.id).where(property_filter)
    property_result = await db.execute(property_ids_query)
    property_ids = [row[0] for row in property_result.fetchall()]

    if not property_ids:
        return success_response({
            "total_conversations": 0,
            "ai_handled_percent": 0,
            "escalation_rate": 0,
            "avg_confidence": 0,
            "avg_response_time_seconds": 0,
            "top_questions": [],
            "knowledge_gaps": [],
        })

    # Get session IDs within period for these properties
    session_query = select(GuestSession.id).where(
        and_(
            GuestSession.property_id.in_(property_ids),
            GuestSession.created_at >= period_start,
        )
    )
    session_result = await db.execute(session_query)
    session_ids = [row[0] for row in session_result.fetchall()]

    # Total conversations (sessions with messages)
    total_conversations_query = select(func.count(func.distinct(Message.guest_session_id))).where(
        and_(
            Message.guest_session_id.in_(session_ids),
            Message.created_at >= period_start,
        )
    )
    total_conversations_result = await db.execute(total_conversations_query)
    total_conversations = total_conversations_result.scalar() or 0

    # AI message stats (messages from AI)
    ai_messages_query = select(
        func.count(Message.id),
        func.avg(Message.confidence),
    ).where(
        and_(
            Message.guest_session_id.in_(session_ids),
            Message.sender == MessageSender.AI,
            Message.created_at >= period_start,
        )
    )
    ai_messages_result = await db.execute(ai_messages_query)
    ai_messages_row = ai_messages_result.fetchone()
    if ai_messages_row:
        ai_message_count = ai_messages_row[0] or 0
        avg_confidence = float(ai_messages_row[1] or 0)
    else:
        ai_message_count = 0
        avg_confidence = 0.0

    # Guest messages (to calculate AI handled percent)
    guest_messages_query = select(func.count(Message.id)).where(
        and_(
            Message.guest_session_id.in_(session_ids),
            Message.sender == MessageSender.GUEST,
            Message.created_at >= period_start,
        )
    )
    guest_messages_result = await db.execute(guest_messages_query)
    guest_message_count = guest_messages_result.scalar() or 0

    # AI handled percent (AI messages / guest messages)
    ai_handled_percent = 0.0
    if guest_message_count > 0:
        ai_handled_percent = min(100, (ai_message_count / guest_message_count) * 100)

    # Escalation stats
    escalation_query = select(func.count(Escalation.id)).where(
        and_(
            Escalation.property_id.in_(property_ids),
            Escalation.created_at >= period_start,
        )
    )
    escalation_result = await db.execute(escalation_query)
    total_escalations = escalation_result.scalar() or 0

    # Escalation rate
    escalation_rate = 0.0
    if total_conversations > 0:
        escalation_rate = (total_escalations / total_conversations) * 100

    # Top questions from guest messages
    top_questions_query = (
        select(
            Message.content,
            func.count(Message.id).label("count"),
        )
        .where(
            and_(
                Message.guest_session_id.in_(session_ids),
                Message.sender == MessageSender.GUEST,
                Message.created_at >= period_start,
            )
        )
        .group_by(Message.content)
        .order_by(func.count(Message.id).desc())
        .limit(5)
    )
    top_questions_result = await db.execute(top_questions_query)
    top_questions = [
        {"question": row[0][:100], "count": row[1]}
        for row in top_questions_result.fetchall()
    ]

    # Knowledge gaps
    knowledge_gaps_query = (
        select(
            KnowledgeGap.question,
            func.count(KnowledgeGap.id).label("count"),
        )
        .where(
            and_(
                KnowledgeGap.property_id.in_(property_ids),
                KnowledgeGap.resolved == False,  # noqa: E712 - SQLAlchemy requires ==
            )
        )
        .group_by(KnowledgeGap.question)
        .order_by(func.count(KnowledgeGap.id).desc())
        .limit(5)
    )
    knowledge_gaps_result = await db.execute(knowledge_gaps_query)
    knowledge_gaps = [
        {"question": row[0], "count": row[1]}
        for row in knowledge_gaps_result.fetchall()
    ]

    return success_response({
        "total_conversations": total_conversations,
        "ai_handled_percent": round(ai_handled_percent, 1),
        "escalation_rate": round(escalation_rate, 1),
        "avg_confidence": round(avg_confidence, 1),
        "avg_response_time_seconds": 0,  # Would need to track response times
        "top_questions": top_questions,
        "knowledge_gaps": knowledge_gaps,
    })


@router.get("/conversations")
async def get_conversation_stats(
    current_host: CurrentHost,
    db: DbSession,
    property_id: UUID | None = Query(None),
    period: Literal["7d", "30d", "90d"] = Query("30d"),
) -> dict[str, Any]:
    """
    Detailed conversation statistics.
    """
    period_start = get_period_start(period)

    # Build property filter
    property_filter = Property.host_id == current_host.id
    if property_id:
        property_filter = and_(property_filter, Property.id == property_id)

    # Get properties
    properties_query = select(Property.id, Property.name).where(property_filter)
    properties_result = await db.execute(properties_query)
    properties = properties_result.fetchall()
    property_ids = [p[0] for p in properties]

    if not property_ids:
        return success_response({
            "by_day": [],
            "by_property": [],
        })

    # Messages by day
    by_day_query = (
        select(
            func.date(Message.created_at).label("date"),
            func.count(Message.id).label("count"),
        )
        .join(GuestSession, Message.guest_session_id == GuestSession.id)
        .where(
            and_(
                GuestSession.property_id.in_(property_ids),
                Message.created_at >= period_start,
            )
        )
        .group_by(func.date(Message.created_at))
        .order_by(func.date(Message.created_at))
    )
    by_day_result = await db.execute(by_day_query)
    by_day = [
        {"date": str(row[0]), "count": row[1]}
        for row in by_day_result.fetchall()
    ]

    # By property
    by_property_query = (
        select(
            Property.name,
            func.count(func.distinct(GuestSession.id)).label("conversations"),
        )
        .join(GuestSession, GuestSession.property_id == Property.id)
        .where(
            and_(
                Property.id.in_(property_ids),
                GuestSession.created_at >= period_start,
            )
        )
        .group_by(Property.id, Property.name)
        .order_by(func.count(func.distinct(GuestSession.id)).desc())
    )
    by_property_result = await db.execute(by_property_query)
    by_property = [
        {"property": row[0], "conversations": row[1]}
        for row in by_property_result.fetchall()
    ]

    return success_response({
        "by_day": by_day,
        "by_property": by_property,
    })


@router.get("/escalations")
async def get_escalation_stats(
    current_host: CurrentHost,
    db: DbSession,
    property_id: UUID | None = Query(None),
    period: Literal["7d", "30d", "90d"] = Query("30d"),
) -> dict[str, Any]:
    """
    Escalation statistics.
    """
    period_start = get_period_start(period)

    # Build property filter
    property_filter = Property.host_id == current_host.id
    if property_id:
        property_filter = and_(property_filter, Property.id == property_id)

    # Get property IDs
    property_ids_query = select(Property.id).where(property_filter)
    property_result = await db.execute(property_ids_query)
    property_ids = [row[0] for row in property_result.fetchall()]

    if not property_ids:
        return success_response({
            "total": 0,
            "by_reason": [],
            "avg_resolution_time_minutes": 0,
        })

    # Total escalations
    total_query = select(func.count(Escalation.id)).where(
        and_(
            Escalation.property_id.in_(property_ids),
            Escalation.created_at >= period_start,
        )
    )
    total_result = await db.execute(total_query)
    total = total_result.scalar() or 0

    # By reason
    by_reason_query = (
        select(
            Escalation.reason,
            func.count(Escalation.id).label("count"),
        )
        .where(
            and_(
                Escalation.property_id.in_(property_ids),
                Escalation.created_at >= period_start,
            )
        )
        .group_by(Escalation.reason)
        .order_by(func.count(Escalation.id).desc())
    )
    by_reason_result = await db.execute(by_reason_query)
    by_reason = [
        {"reason": row[0], "count": row[1]}
        for row in by_reason_result.fetchall()
    ]

    # Average resolution time (for resolved escalations)
    resolution_time_query = select(
        func.avg(
            func.extract(
                "epoch",
                Escalation.resolved_at - Escalation.created_at
            ) / 60  # Convert to minutes
        )
    ).where(
        and_(
            Escalation.property_id.in_(property_ids),
            Escalation.created_at >= period_start,
            Escalation.resolved_at.isnot(None),
        )
    )
    resolution_time_result = await db.execute(resolution_time_query)
    avg_resolution_time = resolution_time_result.scalar() or 0

    return success_response({
        "total": total,
        "by_reason": by_reason,
        "avg_resolution_time_minutes": round(float(avg_resolution_time), 1),
    })


@router.get("/knowledge")
async def get_knowledge_stats(
    current_host: CurrentHost,
    db: DbSession,
    property_id: UUID | None = Query(None),
) -> dict[str, Any]:
    """
    Knowledge base statistics.
    """
    # Build property filter
    property_filter = Property.host_id == current_host.id
    if property_id:
        property_filter = and_(property_filter, Property.id == property_id)

    # Get property IDs
    property_ids_query = select(Property.id).where(property_filter)
    property_result = await db.execute(property_ids_query)
    property_ids = [row[0] for row in property_result.fetchall()]

    if not property_ids:
        return success_response({
            "total_items": 0,
            "answered": 0,
            "unanswered": 0,
            "by_category": [],
            "most_used": [],
        })

    # Total knowledge items
    total_query = select(func.count(KnowledgeItem.id)).where(
        KnowledgeItem.property_id.in_(property_ids)
    )
    total_result = await db.execute(total_query)
    total_items = total_result.scalar() or 0

    # Answered (has answer) vs unanswered
    answered_query = select(func.count(KnowledgeItem.id)).where(
        and_(
            KnowledgeItem.property_id.in_(property_ids),
            KnowledgeItem.answer.isnot(None),
            KnowledgeItem.answer != "",
        )
    )
    answered_result = await db.execute(answered_query)
    answered = answered_result.scalar() or 0
    unanswered = total_items - answered

    # By category
    by_category_query = (
        select(
            KnowledgeItem.category,
            func.count(KnowledgeItem.id).label("count"),
        )
        .where(KnowledgeItem.property_id.in_(property_ids))
        .group_by(KnowledgeItem.category)
        .order_by(func.count(KnowledgeItem.id).desc())
    )
    by_category_result = await db.execute(by_category_query)
    by_category = [
        {"category": row[0] or "uncategorized", "count": row[1]}
        for row in by_category_result.fetchall()
    ]

    # Most used (by times_used if tracked)
    most_used_query = (
        select(
            KnowledgeItem.question,
            KnowledgeItem.times_used,
        )
        .where(
            and_(
                KnowledgeItem.property_id.in_(property_ids),
                KnowledgeItem.times_used > 0,
            )
        )
        .order_by(KnowledgeItem.times_used.desc())
        .limit(5)
    )
    most_used_result = await db.execute(most_used_query)
    most_used = [
        {"question": row[0], "usage_count": row[1]}
        for row in most_used_result.fetchall()
    ]

    return success_response({
        "total_items": total_items,
        "answered": answered,
        "unanswered": unanswered,
        "by_category": by_category,
        "most_used": most_used,
    })
