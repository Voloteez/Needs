"""
Property service - business logic for property operations.
"""

import secrets
import string
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from models.property import Property
from models.knowledge_item import KnowledgeItem
from models.knowledge_gap import KnowledgeGap
from schemas.property import PropertyCreate, PropertyUpdate, PropertyStats
from integrations.hospitable.schemas import HospitableProperty


class PropertyError(Exception):
    """Base exception for property operations."""
    pass


class PropertyNotFoundError(PropertyError):
    """Property not found or not owned by host."""
    pass


class PropertyService:
    """Service for property operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_properties(self, host_id: UUID) -> list[Property]:
        """
        Get all properties for a host.

        Args:
            host_id: The host's UUID

        Returns:
            List of properties owned by the host
        """
        result = await self.db.execute(
            select(Property)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
            .order_by(Property.name)
        )
        return list(result.scalars().all())

    async def get_property(self, property_id: UUID, host_id: UUID) -> Property:
        """
        Get a single property, verifying host ownership.

        Args:
            property_id: The property UUID
            host_id: The host's UUID (for ownership verification)

        Returns:
            The property if found and owned by host

        Raises:
            PropertyNotFoundError: If property not found or not owned by host
        """
        result = await self.db.execute(
            select(Property)
            .where(Property.id == property_id)
            .where(Property.host_id == host_id)
            .where(Property.deleted_at.is_(None))
        )
        property = result.scalar_one_or_none()

        if not property:
            raise PropertyNotFoundError(f"Property {property_id} not found")

        return property

    async def create_property(self, host_id: UUID, data: PropertyCreate) -> Property:
        """
        Create a new property for manual entry (without Hospitable sync).

        Args:
            host_id: The host's UUID
            data: Property creation data

        Returns:
            The newly created property
        """
        from datetime import time as time_type

        # Parse check-in/out times if provided
        check_in_time = None
        check_out_time = None
        if data.check_in_time:
            try:
                parts = data.check_in_time.split(":")
                check_in_time = time_type(int(parts[0]), int(parts[1]) if len(parts) > 1 else 0)
            except (ValueError, IndexError):
                pass
        if data.check_out_time:
            try:
                parts = data.check_out_time.split(":")
                check_out_time = time_type(int(parts[0]), int(parts[1]) if len(parts) > 1 else 0)
            except (ValueError, IndexError):
                pass

        new_property = Property(
            host_id=host_id,
            hospitable_property_id=f"manual-{datetime.now(timezone.utc).timestamp()}",
            name=data.name,
            display_name=data.display_name,
            description=data.description,
            property_type=data.property_type or "apartment",
            address_city=data.address_city,
            address_country=data.address_country or "Unknown",
            bedrooms=data.bedrooms,
            bathrooms=data.bathrooms,
            max_guests=data.max_guests,
            amenities=data.amenities or [],
            house_rules=data.house_rules,
            photo_url=data.photo_url,
            photos=data.photos or [],
            check_in_time=check_in_time,
            check_out_time=check_out_time,
            check_in_instructions=data.check_in_instructions,
        )

        self.db.add(new_property)
        await self.db.commit()
        await self.db.refresh(new_property)

        return new_property

    async def update_property(
        self,
        property_id: UUID,
        host_id: UUID,
        update_data: PropertyUpdate
    ) -> Property:
        """
        Update property settings.

        Args:
            property_id: The property UUID
            host_id: The host's UUID (for ownership verification)
            update_data: The fields to update

        Returns:
            The updated property

        Raises:
            PropertyNotFoundError: If property not found or not owned by host
        """
        property = await self.get_property(property_id, host_id)

        # Update only provided fields
        update_dict = update_data.model_dump(exclude_unset=True)
        for field, value in update_dict.items():
            setattr(property, field, value)

        # Check if property can be activated
        if property.is_selected:
            stats = await self.get_property_stats(property_id, host_id)
            if stats.can_activate and property.status == "not_activated":
                property.status = "activated"
            elif not stats.can_activate and property.status == "activated":
                property.status = "not_activated"

        await self.db.commit()
        await self.db.refresh(property)
        return property

    async def get_property_stats(self, property_id: UUID, host_id: UUID) -> PropertyStats:
        """
        Get knowledge statistics for a property.

        Args:
            property_id: The property UUID
            host_id: The host's UUID (for ownership verification)

        Returns:
            Property statistics
        """
        # Verify ownership
        await self.get_property(property_id, host_id)

        # Total knowledge items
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

        # Required items
        required_result = await self.db.execute(
            select(func.count(KnowledgeItem.id))
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.is_required.is_(True))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        required_items = required_result.scalar() or 0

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

        completeness = int((answered_items / total_items) * 100) if total_items > 0 else 0

        return PropertyStats(
            total_knowledge_items=total_items,
            answered_items=answered_items,
            required_items=required_items,
            required_answered=required_answered,
            completeness_percent=completeness,
            can_activate=required_answered == required_items and required_items > 0,
            open_gaps=open_gaps
        )

    async def activate_property(self, property_id: UUID, host_id: UUID) -> dict:
        """
        Activate property for guests.

        Verifies all required knowledge items are answered.
        Generates guest_link_code if not already set.

        Per 04-architecture spec:
        Response: { status: "active", guest_link_code: string }

        Raises:
            PropertyNotFoundError: If property not found
            ValueError: If required knowledge items are not answered
        """
        property = await self.get_property(property_id, host_id)
        stats = await self.get_property_stats(property_id, host_id)

        if not stats.can_activate:
            raise ValueError(
                f"Cannot activate: {stats.required_answered}/{stats.required_items} "
                f"required knowledge items answered"
            )

        # Generate guest_link_code if not set
        if not property.guest_link_code:
            code = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
            property.guest_link_code = code

        property.status = "active"
        property.is_selected = True

        await self.db.commit()
        await self.db.refresh(property)

        return {
            "status": property.status,
            "guest_link_code": property.guest_link_code,
        }

    async def toggle_selection(self, property_id: UUID, host_id: UUID, is_selected: bool) -> Property:
        """
        Toggle whether a property is selected for NEEDS.

        Args:
            property_id: The property UUID
            host_id: The host's UUID
            is_selected: Whether to select the property

        Returns:
            The updated property
        """
        property = await self.get_property(property_id, host_id)
        property.is_selected = is_selected

        # Update status based on knowledge completeness
        if is_selected:
            stats = await self.get_property_stats(property_id, host_id)
            property.status = "activated" if stats.can_activate else "not_activated"
        else:
            property.status = "not_activated"

        await self.db.commit()
        await self.db.refresh(property)
        return property

    async def toggle_enabled(self, property_id: UUID, host_id: UUID, is_enabled: bool) -> Property:
        """
        Toggle whether a property is enabled (temporary on/off).

        Args:
            property_id: The property UUID
            host_id: The host's UUID
            is_enabled: Whether to enable the property

        Returns:
            The updated property
        """
        property = await self.get_property(property_id, host_id)
        property.is_enabled = is_enabled

        await self.db.commit()
        await self.db.refresh(property)
        return property

    async def delete_property(self, property_id: UUID, host_id: UUID) -> None:
        """
        Soft-delete a property by setting deleted_at.

        Args:
            property_id: The property UUID
            host_id: The host's UUID (for ownership verification)

        Raises:
            PropertyNotFoundError: If property not found or not owned by host
        """
        property = await self.get_property(property_id, host_id)
        property.deleted_at = datetime.now(timezone.utc)
        await self.db.commit()

    async def sync_from_hospitable(
        self,
        host_id: UUID,
        hospitable_properties: list[HospitableProperty],
    ) -> tuple[list[Property], int, int]:
        """
        Sync properties from Hospitable API data.

        Creates new properties or updates existing ones based on hospitable_property_id.
        This is the single source of truth for property sync logic - used by both
        /sync and /connect-hospitable endpoints.

        Args:
            host_id: The host's UUID
            hospitable_properties: List of properties from Hospitable API

        Returns:
            Tuple of (synced_properties, created_count, updated_count)
        """
        synced: list[Property] = []
        created_count = 0
        updated_count = 0

        for hp in hospitable_properties:
            # Check if property already exists for this host
            result = await self.db.execute(
                select(Property).where(
                    Property.host_id == host_id,
                    Property.hospitable_property_id == hp.id,
                    Property.deleted_at.is_(None),
                )
            )
            existing = result.scalar_one_or_none()

            if existing:
                # Update existing property
                existing.name = hp.name
                if hp.address:
                    existing.address_street = hp.address.street
                    existing.address_city = hp.address.city
                    existing.address_state = hp.address.state
                    existing.address_country = hp.address.country or "Unknown"
                    existing.address_postal_code = hp.address.postal_code
                if hp.coordinates:
                    existing.latitude = hp.coordinates.latitude
                    existing.longitude = hp.coordinates.longitude
                existing.last_synced_at = datetime.now(timezone.utc)
                existing.sync_error = None
                synced.append(existing)
                updated_count += 1
            else:
                # Create new property
                new_property = Property(
                    host_id=host_id,
                    hospitable_property_id=hp.id,
                    name=hp.name,
                    address_street=hp.address.street if hp.address else None,
                    address_city=hp.address.city if hp.address else None,
                    address_state=hp.address.state if hp.address else None,
                    address_country=(
                        hp.address.country if hp.address and hp.address.country else "Unknown"
                    ),
                    address_postal_code=hp.address.postal_code if hp.address else None,
                    latitude=hp.coordinates.latitude if hp.coordinates else None,
                    longitude=hp.coordinates.longitude if hp.coordinates else None,
                    last_synced_at=datetime.now(timezone.utc),
                )
                self.db.add(new_property)
                synced.append(new_property)
                created_count += 1

        await self.db.commit()

        # Refresh all synced properties to get generated fields
        for p in synced:
            await self.db.refresh(p)

        return synced, created_count, updated_count
