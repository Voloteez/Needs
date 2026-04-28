"""
Database model tests.

Per 08-quality-operations.md specifications.
"""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from models import Host, Property, Booking, GuestSession


@pytest.mark.asyncio
async def test_host_creation(db_session: AsyncSession, test_host: Host):
    """Test that host fixture creates a valid host."""
    assert test_host.id is not None
    assert test_host.email == "test@example.com"
    assert test_host.name == "Test Host"


@pytest.mark.asyncio
async def test_property_creation(db_session: AsyncSession, test_property: Property):
    """Test that property fixture creates a valid property."""
    assert test_property.id is not None
    assert test_property.name == "Test Property"
    assert test_property.host_id is not None
    assert test_property.status == "activated"


@pytest.mark.asyncio
async def test_booking_creation(db_session: AsyncSession, test_booking: Booking):
    """Test that booking fixture creates a valid booking."""
    assert test_booking.id is not None
    assert test_booking.guest_name == "Test Guest"
    assert test_booking.status == "confirmed"


@pytest.mark.asyncio
async def test_guest_session_creation(
    db_session: AsyncSession,
    test_guest_session: GuestSession,
):
    """Test that guest session fixture creates a valid session."""
    assert test_guest_session.id is not None
    assert test_guest_session.status == "active"
    assert test_guest_session.property_id is not None
    assert test_guest_session.booking_id is not None


@pytest.mark.asyncio
async def test_property_host_relationship(
    db_session: AsyncSession,
    test_property: Property,
    test_host: Host,
):
    """Test that property has correct host relationship."""
    assert test_property.host_id == test_host.id
