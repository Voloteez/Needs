"""
Knowledge service - business logic for knowledge items and gaps.
"""

import logging
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession

from models.knowledge_item import KnowledgeItem
from models.knowledge_gap import KnowledgeGap
from models.property import Property
from schemas.knowledge import (
    KnowledgeItemCreate,
    KnowledgeItemUpdate,
    KnowledgeSummary,
    KnowledgeGapResolve,
    KnowledgeGapResponse,
)

logger = logging.getLogger(__name__)


class KnowledgeError(Exception):
    """Base exception for knowledge operations."""
    pass


class KnowledgeItemNotFoundError(KnowledgeError):
    """Knowledge item not found."""
    pass


class KnowledgeGapNotFoundError(KnowledgeError):
    """Knowledge gap not found."""
    pass


class KnowledgeService:
    """Service for knowledge item and gap operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ==================== Knowledge Items ====================

    async def get_knowledge_items(
        self,
        property_id: UUID,
        category: str | None = None,
        answered_only: bool = False,
        required_only: bool = False
    ) -> list[KnowledgeItem]:
        """
        Get knowledge items for a property.

        Args:
            property_id: The property UUID
            category: Optional category filter
            answered_only: Only return items with answers
            required_only: Only return required items

        Returns:
            List of knowledge items
        """
        query = (
            select(KnowledgeItem)
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.deleted_at.is_(None))
        )

        if category:
            query = query.where(KnowledgeItem.category == category)

        if answered_only:
            query = query.where(KnowledgeItem.answer.isnot(None))

        if required_only:
            query = query.where(KnowledgeItem.is_required.is_(True))

        query = query.order_by(
            desc(KnowledgeItem.is_required),
            KnowledgeItem.category,
            KnowledgeItem.created_at
        )

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_knowledge_item(
        self,
        item_id: UUID,
        property_id: UUID
    ) -> KnowledgeItem:
        """
        Get a single knowledge item.

        Args:
            item_id: The knowledge item UUID
            property_id: The property UUID (for verification)

        Returns:
            The knowledge item

        Raises:
            KnowledgeItemNotFoundError: If item not found
        """
        result = await self.db.execute(
            select(KnowledgeItem)
            .where(KnowledgeItem.id == item_id)
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        item = result.scalar_one_or_none()

        if not item:
            raise KnowledgeItemNotFoundError(f"Knowledge item {item_id} not found")

        return item

    async def create_knowledge_item(
        self,
        property_id: UUID,
        data: KnowledgeItemCreate
    ) -> KnowledgeItem:
        """
        Create a new knowledge item.

        Args:
            property_id: The property UUID
            data: The knowledge item data

        Returns:
            The created knowledge item
        """
        item = KnowledgeItem(
            property_id=property_id,
            question=data.question,
            answer=data.answer,
            category=data.category,
            is_required=data.is_required,
            source=data.source,
            media=data.media,
        )

        self.db.add(item)
        await self.db.commit()
        await self.db.refresh(item)

        # Update property knowledge completeness
        await self._update_property_completeness(property_id)

        return item

    async def update_knowledge_item(
        self,
        item_id: UUID,
        property_id: UUID,
        data: KnowledgeItemUpdate
    ) -> KnowledgeItem:
        """
        Update a knowledge item.

        Args:
            item_id: The knowledge item UUID
            property_id: The property UUID
            data: The fields to update

        Returns:
            The updated knowledge item

        Raises:
            KnowledgeItemNotFoundError: If item not found
        """
        item = await self.get_knowledge_item(item_id, property_id)

        update_dict = data.model_dump(exclude_unset=True)
        for field, value in update_dict.items():
            setattr(item, field, value)

        await self.db.commit()
        await self.db.refresh(item)

        # Update property knowledge completeness
        await self._update_property_completeness(property_id)

        return item

    async def delete_knowledge_item(self, item_id: UUID, property_id: UUID) -> None:
        """
        Soft delete a knowledge item.

        Args:
            item_id: The knowledge item UUID
            property_id: The property UUID

        Raises:
            KnowledgeItemNotFoundError: If item not found
        """
        item = await self.get_knowledge_item(item_id, property_id)
        item.deleted_at = datetime.now(timezone.utc)

        await self.db.commit()

        # Update property knowledge completeness
        await self._update_property_completeness(property_id)

    # ==================== Knowledge Gaps ====================

    async def get_knowledge_gaps(
        self,
        property_id: UUID,
        resolved: bool | None = None,
        limit: int = 50
    ) -> list[KnowledgeGap]:
        """
        Get knowledge gaps for a property.

        Args:
            property_id: The property UUID
            resolved: Optional filter by resolved status
            limit: Maximum number of results

        Returns:
            List of knowledge gaps
        """
        query = (
            select(KnowledgeGap)
            .where(KnowledgeGap.property_id == property_id)
        )

        if resolved is not None:
            query = query.where(KnowledgeGap.resolved == resolved)

        query = query.order_by(
            desc(KnowledgeGap.attempts),
            desc(KnowledgeGap.created_at)
        ).limit(limit)

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_knowledge_gap(
        self,
        gap_id: UUID,
        property_id: UUID
    ) -> KnowledgeGap:
        """
        Get a single knowledge gap.

        Args:
            gap_id: The knowledge gap UUID
            property_id: The property UUID (for verification)

        Returns:
            The knowledge gap

        Raises:
            KnowledgeGapNotFoundError: If gap not found
        """
        result = await self.db.execute(
            select(KnowledgeGap)
            .where(KnowledgeGap.id == gap_id)
            .where(KnowledgeGap.property_id == property_id)
        )
        gap = result.scalar_one_or_none()

        if not gap:
            raise KnowledgeGapNotFoundError(f"Knowledge gap {gap_id} not found")

        return gap

    async def resolve_knowledge_gap(
        self,
        gap_id: UUID,
        property_id: UUID,
        data: KnowledgeGapResolve
    ) -> tuple[KnowledgeGap, KnowledgeItem]:
        """
        Resolve a knowledge gap by creating a knowledge item.

        Args:
            gap_id: The knowledge gap UUID
            property_id: The property UUID
            data: The answer data

        Returns:
            Tuple of (updated gap, created knowledge item)

        Raises:
            KnowledgeGapNotFoundError: If gap not found
        """
        gap = await self.get_knowledge_gap(gap_id, property_id)

        # Create knowledge item from the gap
        item = KnowledgeItem(
            property_id=property_id,
            question=gap.question,
            answer=data.answer,
            category=data.category,
            source="escalation",
            is_required=False,
        )
        self.db.add(item)

        # Mark gap as resolved
        gap.resolved = True
        gap.resolved_knowledge_item_id = item.id
        gap.resolved_at = datetime.now(timezone.utc)

        await self.db.commit()
        await self.db.refresh(gap)
        await self.db.refresh(item)

        # Update property knowledge completeness
        await self._update_property_completeness(property_id)

        return gap, item

    # ==================== Summary ====================

    async def get_knowledge_summary(self, property_id: UUID) -> KnowledgeSummary:
        """
        Get a summary of knowledge for a property.

        Args:
            property_id: The property UUID

        Returns:
            Knowledge summary with stats
        """
        # Total items
        total_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        total_items = total_result.scalar() or 0

        # Answered items
        answered_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.answer.isnot(None))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        answered_items = answered_result.scalar() or 0

        # Items by category
        category_result = await self.db.execute(
            select(KnowledgeItem.category, func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.deleted_at.is_(None))
            .group_by(KnowledgeItem.category)
        )
        by_category = {row[0]: row[1] for row in category_result.all()}

        # Required items
        required_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.is_required.is_(True))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        required_total = required_result.scalar() or 0

        # Required answered
        required_answered_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.is_required.is_(True))
            .where(KnowledgeItem.answer.isnot(None))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        required_answered = required_answered_result.scalar() or 0

        # Open gaps
        gaps_result = await self.db.execute(
            select(func.count(KnowledgeGap.id))
            .where(KnowledgeGap.property_id == property_id)
            .where(KnowledgeGap.resolved.is_(False))
        )
        open_gaps = gaps_result.scalar() or 0

        # Most asked gaps (top 5)
        most_asked_models = await self.get_knowledge_gaps(
            property_id,
            resolved=False,
            limit=5
        )
        most_asked_gaps = [
            KnowledgeGapResponse.model_validate(gap)
            for gap in most_asked_models
        ]

        return KnowledgeSummary(
            total_items=total_items,
            answered_items=answered_items,
            unanswered_items=total_items - answered_items,
            by_category=by_category,
            required_total=required_total,
            required_answered=required_answered,
            can_activate=required_answered == required_total and required_total > 0,
            open_gaps=open_gaps,
            most_asked_gaps=most_asked_gaps,
        )

    # ==================== Two-Tier Knowledge Search ====================

    async def search_knowledge(
        self,
        property_id: UUID,
        query: str,
        limit: int = 10,
    ) -> list[KnowledgeItem]:
        """
        Two-tier knowledge search per 06-knowledge-system.md spec.

        Tier 1: Full-text search (search_vector @@ plainto_tsquery)
        Tier 2: Semantic search (pgvector cosine similarity)

        Returns combined, deduplicated results.

        Args:
            property_id: The property UUID
            query: The guest's question text
            limit: Max results to return

        Returns:
            List of relevant knowledge items, ranked by relevance
        """
        from sqlalchemy import text

        results = []
        seen_ids = set()

        # ---- Tier 1: Full-text search using search_vector ----
        try:
            tier1_query = text("""
                SELECT id, question, answer, category, is_required, source,
                       times_used, last_used_at, created_at, updated_at,
                       ts_rank(search_vector, plainto_tsquery('english', :query)) AS rank
                FROM knowledge_items
                WHERE property_id = :property_id
                  AND deleted_at IS NULL
                  AND answer IS NOT NULL
                  AND search_vector @@ plainto_tsquery('english', :query)
                ORDER BY rank DESC
                LIMIT :limit
            """)

            tier1_result = await self.db.execute(
                tier1_query,
                {"property_id": property_id, "query": query, "limit": limit},
            )
            tier1_rows = tier1_result.fetchall()

            # Batch fetch ORM objects to avoid N+1 queries
            tier1_ids = [row[0] for row in tier1_rows if row[0] not in seen_ids]
            if tier1_ids:
                batch_result = await self.db.execute(
                    select(KnowledgeItem).where(KnowledgeItem.id.in_(tier1_ids))
                )
                items_by_id = {item.id: item for item in batch_result.scalars().all()}
                for row in tier1_rows:
                    item_id = row[0]
                    if item_id not in seen_ids and item_id in items_by_id:
                        results.append(items_by_id[item_id])
                        seen_ids.add(item_id)
        except Exception as e:
            logger.warning(f"Tier 1 full-text search failed: {e}")

        # ---- Tier 2: Semantic search using pgvector ----
        if len(results) < limit:
            try:
                from integrations.gemini.client import GeminiClient

                gemini = GeminiClient()
                query_embedding = await gemini.generate_embedding(query)

                remaining = limit - len(results)
                tier2_query = text("""
                    SELECT id, question, answer, category,
                           1 - (embedding <=> :embedding::vector) AS similarity
                    FROM knowledge_items
                    WHERE property_id = :property_id
                      AND deleted_at IS NULL
                      AND answer IS NOT NULL
                      AND embedding IS NOT NULL
                    ORDER BY embedding <=> :embedding::vector
                    LIMIT :limit
                """)

                tier2_result = await self.db.execute(
                    tier2_query,
                    {
                        "property_id": property_id,
                        "embedding": str(query_embedding),
                        "limit": remaining,
                    },
                )
                tier2_rows = tier2_result.fetchall()

                # Batch fetch ORM objects to avoid N+1 queries
                tier2_ids = [row[0] for row in tier2_rows if row[0] not in seen_ids]
                if tier2_ids:
                    batch_result = await self.db.execute(
                        select(KnowledgeItem).where(KnowledgeItem.id.in_(tier2_ids))
                    )
                    items_by_id = {item.id: item for item in batch_result.scalars().all()}
                    for row in tier2_rows:
                        item_id = row[0]
                        if item_id not in seen_ids and item_id in items_by_id:
                            results.append(items_by_id[item_id])
                            seen_ids.add(item_id)
            except Exception as e:
                logger.warning(f"Tier 2 semantic search failed: {e}")

        # ---- Fallback: Basic query if both tiers returned nothing ----
        if not results:
            fallback_result = await self.db.execute(
                select(KnowledgeItem)
                .where(
                    KnowledgeItem.property_id == property_id,
                    KnowledgeItem.deleted_at.is_(None),
                    KnowledgeItem.answer.isnot(None),
                )
                .order_by(KnowledgeItem.times_used.desc())
                .limit(limit)
            )
            results = list(fallback_result.scalars().all())

        return results

    # ==================== AI Generation ====================

    async def generate_initial_questions(self, property_id: UUID, prop: Property) -> int:
        """
        Generate starter questions for a property using Gemini AI.

        Args:
            property_id: The property UUID
            prop: The property model

        Returns:
            Number of questions generated
        """
        try:
            from integrations.gemini.client import GeminiClient
            gemini = GeminiClient()

            property_data = {
                "name": prop.display_name or prop.name,
                "type": prop.property_type or "vacation rental",
                "city": prop.address_city or "",
                "country": prop.address_country or "",
                "bedrooms": prop.bedrooms,
                "amenities": prop.amenities or [],
                "house_rules": prop.house_rules or "",
            }

            questions = await gemini.generate_questions(property_data)

            # Create knowledge items for each question
            created = 0
            for question in questions:
                # Check if similar question already exists
                existing = await self.db.execute(
                    select(KnowledgeItem)
                    .where(KnowledgeItem.property_id == property_id)
                    .where(KnowledgeItem.question == question)
                    .where(KnowledgeItem.deleted_at.is_(None))
                )
                if existing.scalar_one_or_none():
                    continue

                # Determine if this is a critical question
                q_lower = question.lower()
                is_critical = any(
                    kw in q_lower for kw in ["wifi", "check-in", "check-out", "key", "door", "code", "parking"]
                )

                item = KnowledgeItem(
                    property_id=property_id,
                    question=question,
                    category="critical" if is_critical else "other",
                    is_required=is_critical,
                    source="ai_generated",
                )
                self.db.add(item)
                created += 1

            await self.db.commit()

            # Update property completeness
            await self._update_property_completeness(property_id)

            return created

        except Exception as e:
            logger.error(f"Failed to generate questions: {e}")
            # Fallback: create default questions
            return await self._create_default_questions(property_id)

    async def _create_default_questions(self, property_id: UUID) -> int:
        """Create default knowledge items as fallback."""
        defaults = [
            ("What is the WiFi password?", "critical", True),
            ("What time is check-in/check-out?", "critical", True),
            ("How does the heating/AC work?", "amenity", False),
            ("Where can I park?", "critical", True),
            ("What are the house rules?", "house_rules", False),
            ("How do I use the washing machine?", "amenity", False),
            ("Is there a coffee maker?", "amenity", False),
            ("What's the best way to get to the property?", "local", False),
            ("Are there any good restaurants nearby?", "local", False),
            ("Where is the nearest grocery store?", "local", False),
        ]

        created = 0
        for question, category, is_required in defaults:
            existing = await self.db.execute(
                select(KnowledgeItem)
                .where(KnowledgeItem.property_id == property_id)
                .where(KnowledgeItem.question == question)
                .where(KnowledgeItem.deleted_at.is_(None))
            )
            if existing.scalar_one_or_none():
                continue

            item = KnowledgeItem(
                property_id=property_id,
                question=question,
                category=category,
                is_required=is_required,
                source="ai_generated",
            )
            self.db.add(item)
            created += 1

        await self.db.commit()
        await self._update_property_completeness(property_id)
        return created

    # ==================== Helpers ====================

    async def _update_property_completeness(self, property_id: UUID) -> None:
        """
        Update the cached knowledge_completeness on the property.

        Args:
            property_id: The property UUID
        """
        # Get counts
        total_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        total = total_result.scalar() or 0

        answered_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.answer.isnot(None))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        answered = answered_result.scalar() or 0

        # Calculate completeness
        completeness = int((answered / total) * 100) if total > 0 else 0

        # Update property
        result = await self.db.execute(
            select(Property).where(Property.id == property_id)
        )
        property = result.scalar_one_or_none()
        if property:
            property.knowledge_completeness = completeness

            # Check if status should change
            required_result = await self.db.execute(
                select(func.count(KnowledgeItem.id))
                .where(KnowledgeItem.property_id == property_id)
                .where(KnowledgeItem.is_required.is_(True))
                .where(KnowledgeItem.deleted_at.is_(None))
            )
            required_total = required_result.scalar() or 0

            required_answered_result = await self.db.execute(
                select(func.count(KnowledgeItem.id))
                .where(KnowledgeItem.property_id == property_id)
                .where(KnowledgeItem.is_required.is_(True))
                .where(KnowledgeItem.answer.isnot(None))
                .where(KnowledgeItem.deleted_at.is_(None))
            )
            required_answered = required_answered_result.scalar() or 0

            can_activate = required_answered == required_total and required_total > 0

            if property.is_selected:
                property.status = "activated" if can_activate else "not_activated"

            await self.db.commit()
