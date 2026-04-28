"""
Escalation service - business logic for handling escalations.
"""

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from models.escalation import Escalation, EscalationStatus, EscalationReason, ResolvedBy
from models.property import Property
from models.guest_session import GuestSession
from models.message import Message, MessageSender
from models.knowledge_item import KnowledgeItem
from schemas.escalation import (
    EscalationCreate,
    EscalationResolve,
    EscalationStats,
)


class EscalationError(Exception):
    """Base exception for escalation operations."""
    pass


class EscalationNotFoundError(EscalationError):
    """Escalation not found or not accessible."""
    pass


class EscalationService:
    """Service for escalation operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_escalations(
        self,
        host_id: UUID,
        status: EscalationStatus | None = None,
        property_id: UUID | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[Escalation]:
        """
        Get escalations for a host's properties.

        Args:
            host_id: The host UUID (for tenant isolation)
            status: Optional status filter
            property_id: Optional property filter
            limit: Maximum number of results
            offset: Number of results to skip

        Returns:
            List of escalations with enriched data
        """
        # Build query with tenant isolation through property
        query = (
            select(Escalation)
            .join(Property, Escalation.property_id == Property.id)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
        )

        if status:
            query = query.where(Escalation.status == status.value)

        if property_id:
            query = query.where(Escalation.property_id == property_id)

        query = (
            query
            .options(
                selectinload(Escalation.parent_property),
                selectinload(Escalation.guest_session),
                selectinload(Escalation.trigger_message),
            )
            .order_by(Escalation.created_at.desc())
            .limit(limit)
            .offset(offset)
        )

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_escalation(
        self,
        escalation_id: UUID,
        host_id: UUID,
    ) -> Escalation:
        """
        Get a single escalation with verification.

        Args:
            escalation_id: The escalation UUID
            host_id: The host UUID (for tenant isolation)

        Returns:
            The escalation

        Raises:
            EscalationNotFoundError: If escalation not found or not accessible
        """
        result = await self.db.execute(
            select(Escalation)
            .join(Property, Escalation.property_id == Property.id)
            .where(Escalation.id == escalation_id)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
            .options(
                selectinload(Escalation.parent_property),
                selectinload(Escalation.guest_session),
                selectinload(Escalation.trigger_message),
            )
        )
        escalation = result.scalar_one_or_none()

        if not escalation:
            raise EscalationNotFoundError(f"Escalation {escalation_id} not found")

        return escalation

    async def create_escalation(
        self,
        data: EscalationCreate,
    ) -> Escalation:
        """
        Create a new escalation (called by chat service).

        Args:
            data: The escalation data

        Returns:
            The created escalation
        """
        escalation = Escalation(
            property_id=data.property_id,
            guest_session_id=data.guest_session_id,
            trigger_message_id=data.trigger_message_id,
            reason=data.reason.value,
            status=EscalationStatus.PENDING.value,
        )

        self.db.add(escalation)
        await self.db.commit()
        await self.db.refresh(escalation)

        return escalation

    async def resolve_escalation(
        self,
        escalation_id: UUID,
        host_id: UUID,
        data: EscalationResolve,
    ) -> Escalation:
        """
        Resolve an escalation with a response.

        Args:
            escalation_id: The escalation UUID
            host_id: The host UUID
            data: The resolution data

        Returns:
            The updated escalation

        Raises:
            EscalationNotFoundError: If escalation not found
        """
        escalation = await self.get_escalation(escalation_id, host_id)

        # Create a response message to the guest
        resolution_message = None
        if escalation.guest_session_id:
            resolution_message = Message(
                guest_session_id=escalation.guest_session_id,
                sender=MessageSender.HOST,
                content=data.response_to_guest,
            )
            self.db.add(resolution_message)
            await self.db.flush()

        # Optionally create a knowledge item
        knowledge_item_created = False
        if data.save_as_knowledge and data.knowledge_question:
            knowledge_item = KnowledgeItem(
                property_id=escalation.property_id,
                question=data.knowledge_question,
                answer=data.response_to_guest,
                category="other",
                source="escalation",
                is_required=False,
            )
            self.db.add(knowledge_item)
            knowledge_item_created = True

        # Update escalation
        escalation.status = EscalationStatus.RESOLVED.value
        escalation.resolution_message_id = resolution_message.id if resolution_message else None
        escalation.resolution_notes = data.response_to_guest
        escalation.resolved_by = ResolvedBy.HOST
        escalation.resolved_at = datetime.now(timezone.utc)
        escalation.knowledge_item_created = knowledge_item_created

        await self.db.commit()
        await self.db.refresh(escalation)

        return escalation

    async def get_escalation_stats(
        self,
        host_id: UUID,
        property_id: UUID | None = None,
    ) -> EscalationStats:
        """
        Get escalation statistics for a host.

        Args:
            host_id: The host UUID
            property_id: Optional property filter

        Returns:
            Escalation statistics
        """
        # Base query with tenant isolation
        base_query = (
            select(Escalation)
            .join(Property, Escalation.property_id == Property.id)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
        )

        if property_id:
            base_query = base_query.where(Escalation.property_id == property_id)

        # Pending count
        pending_result = await self.db.execute(
            select(func.count(Escalation.id))
            .select_from(base_query.where(Escalation.status == EscalationStatus.PENDING.value).subquery())
        )
        pending = pending_result.scalar() or 0

        # Resolved count
        resolved_result = await self.db.execute(
            select(func.count(Escalation.id))
            .select_from(base_query.where(Escalation.status == EscalationStatus.RESOLVED.value).subquery())
        )
        resolved = resolved_result.scalar() or 0

        # Expired count
        expired_result = await self.db.execute(
            select(func.count(Escalation.id))
            .select_from(base_query.where(Escalation.status == EscalationStatus.EXPIRED.value).subquery())
        )
        expired = expired_result.scalar() or 0

        # Average resolution time (for resolved escalations)
        avg_time_result = await self.db.execute(
            select(
                func.avg(
                    func.extract('epoch', Escalation.resolved_at) -
                    func.extract('epoch', Escalation.created_at)
                ) / 60  # Convert to minutes
            )
            .select_from(
                base_query
                .where(Escalation.status == EscalationStatus.RESOLVED.value)
                .where(Escalation.resolved_at.isnot(None))
                .subquery()
            )
        )
        avg_resolution_time = avg_time_result.scalar()

        return EscalationStats(
            pending=pending,
            resolved=resolved,
            expired=expired,
            total=pending + resolved + expired,
            avg_resolution_time_minutes=float(avg_resolution_time) if avg_resolution_time else None,
        )

    async def get_pending_count(self, host_id: UUID) -> int:
        """
        Get count of pending escalations for a host.

        Args:
            host_id: The host UUID

        Returns:
            Count of pending escalations
        """
        result = await self.db.execute(
            select(func.count(Escalation.id))
            .join(Property, Escalation.property_id == Property.id)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
            .where(Escalation.status == EscalationStatus.PENDING.value)
        )
        return result.scalar() or 0

    def enrich_escalation(self, escalation: Escalation) -> dict:
        """
        Enrich an escalation with related data for API response.

        Args:
            escalation: The escalation to enrich

        Returns:
            Dict with enriched fields
        """
        enriched: dict[str, str | None] = {
            "property_name": None,
            "guest_name": None,
            "trigger_message_content": None,
        }

        if escalation.parent_property:
            enriched["property_name"] = (
                escalation.parent_property.display_name or
                escalation.parent_property.name
            )

        if escalation.guest_session and escalation.guest_session.booking:
            enriched["guest_name"] = escalation.guest_session.booking.guest_name

        if escalation.trigger_message:
            enriched["trigger_message_content"] = escalation.trigger_message.content

        return enriched
