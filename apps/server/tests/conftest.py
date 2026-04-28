"""
Pytest configuration and fixtures for NEEDS API tests.

Per 08-quality-operations.md specifications.
"""

import asyncio
import os
from collections.abc import AsyncGenerator, Generator
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import NullPool

from config import settings
from core.database import Base, get_db
from core.security import create_jwt_token, hash_password
from main import app
from models import Host, Property, Booking, GuestSession


# =============================================================================
# Database Fixtures
# =============================================================================

# Use PostgreSQL for tests (required for UUID and JSONB types)
TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://needs:needs@localhost:5432/needs_test"
)


@pytest.fixture(scope="session")
def event_loop() -> Generator[asyncio.AbstractEventLoop, None, None]:
    """Create an event loop for the test session."""
    policy = asyncio.get_event_loop_policy()
    loop = policy.new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="function")
async def async_engine():
    """Create a test database engine."""
    # Use the main database for now (needs_test would be better for isolation)
    db_url = settings.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://")

    engine = create_async_engine(
        db_url,
        poolclass=NullPool,
        echo=False,
    )

    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    # Clean up tables after test
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def db_session(async_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create a test database session."""
    async_session_maker = async_sessionmaker(
        async_engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autocommit=False,
        autoflush=False,
    )
    async with async_session_maker() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture(scope="function")
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """Create a test client with database session override."""

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac

    app.dependency_overrides.clear()


# =============================================================================
# Test Data Fixtures
# =============================================================================

@pytest_asyncio.fixture
async def test_host(db_session: AsyncSession) -> Host:
    """Create a test host."""
    host = Host(
        id=uuid4(),
        hospitable_user_id=f"hosp_{uuid4().hex[:8]}",
        email="test@example.com",
        name="Test Host",
        language="en",
        timezone="UTC",
    )
    db_session.add(host)
    await db_session.commit()
    await db_session.refresh(host)
    return host


@pytest_asyncio.fixture
async def test_property(db_session: AsyncSession, test_host: Host) -> Property:
    """Create a test property."""
    prop = Property(
        id=uuid4(),
        host_id=test_host.id,
        hospitable_property_id=f"prop_{uuid4().hex[:8]}",
        name="Test Property",
        address_country="France",
        address_city="Paris",
        guest_link_code=uuid4().hex[:8].upper(),
        status="activated",
        is_selected=True,
        is_enabled=True,
    )
    db_session.add(prop)
    await db_session.commit()
    await db_session.refresh(prop)
    return prop


@pytest_asyncio.fixture
async def test_booking(
    db_session: AsyncSession,
    test_property: Property,
) -> Booking:
    """Create a test booking."""
    booking = Booking(
        id=uuid4(),
        property_id=test_property.id,
        hospitable_booking_id=f"book_{uuid4().hex[:8]}",
        guest_name="Test Guest",
        guest_email="guest@example.com",
        guest_phone="+1234567890",
        check_in_date=datetime.now(timezone.utc).date() + timedelta(days=1),
        check_out_date=datetime.now(timezone.utc).date() + timedelta(days=5),
        status="confirmed",
    )
    db_session.add(booking)
    await db_session.commit()
    await db_session.refresh(booking)
    return booking


@pytest_asyncio.fixture
async def test_guest_session(
    db_session: AsyncSession,
    test_property: Property,
    test_booking: Booking,
) -> GuestSession:
    """Create a test guest session."""
    session = GuestSession(
        id=uuid4(),
        property_id=test_property.id,
        booking_id=test_booking.id,
        access_code=uuid4().hex[:8].upper(),
        otp_hash=hash_password("123456"),
        status="active",
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db_session.add(session)
    await db_session.commit()
    await db_session.refresh(session)
    return session


# =============================================================================
# Authentication Fixtures
# =============================================================================

@pytest.fixture
def host_token(test_host: Host) -> str:
    """Create a JWT token for the test host."""
    return create_jwt_token(
        data={"sub": str(test_host.id)},
        token_type="host",
    )


@pytest.fixture
def guest_token(test_guest_session: GuestSession) -> str:
    """Create a JWT token for the test guest session."""
    return create_jwt_token(
        data={"sub": str(test_guest_session.id)},
        token_type="guest",
    )


@pytest.fixture
def authenticated_client(client: AsyncClient, host_token: str) -> AsyncClient:
    """Client with host authentication."""
    client.cookies.set("needs_token", host_token)
    return client


@pytest.fixture
def guest_client(client: AsyncClient, guest_token: str) -> AsyncClient:
    """Client with guest authentication."""
    client.cookies.set("needs_guest_token", guest_token)
    return client


# =============================================================================
# Utility Fixtures
# =============================================================================

@pytest.fixture
def mock_settings(monkeypatch):
    """Override settings for tests."""
    def _mock_settings(**kwargs):
        for key, value in kwargs.items():
            monkeypatch.setattr(settings, key, value)
    return _mock_settings
