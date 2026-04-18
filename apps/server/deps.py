"""
API Route Dependencies - Authentication and Authorization.

Per 07-security.md specifications:
- Hosts authenticate via JWT in HttpOnly cookie
- Guests authenticate via session token in HttpOnly cookie
- All queries must enforce tenant isolation
"""

from typing import Annotated
from uuid import UUID

from fastapi import Cookie, Depends, Header, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from core.database import get_db
from core.exceptions import AuthenticationError, AuthorizationError, NotFoundError
from core.security import decode_jwt_token
from models.host import Host
from models.guest_session import GuestSession
from models.property import Property


# =============================================================================
# Host Authentication Dependencies
# =============================================================================

async def get_current_host(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    needs_token: Annotated[str | None, Cookie(alias="needs_token")] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> Host:
    """
    Get the currently authenticated host from JWT cookie.

    Token can be provided via:
    - HttpOnly cookie named 'needs_token' (preferred)
    - Authorization header: 'Bearer <token>'

    Raises:
        AuthenticationError: If no valid token provided or host not found
    """
    token = None

    # Try cookie first (preferred method)
    if needs_token:
        token = needs_token
    # Then try Authorization header
    elif authorization and authorization.startswith("Bearer "):
        token = authorization[7:]

    if not token:
        raise AuthenticationError("Not authenticated")

    # Decode and validate token
    payload = decode_jwt_token(token)
    if not payload:
        raise AuthenticationError("Invalid or expired token")

    # Verify token type
    if payload.get("type") != "host":
        raise AuthenticationError("Invalid token type")

    # Extract host ID from token
    host_id_str = payload.get("sub")
    if not host_id_str:
        raise AuthenticationError("Invalid token payload")

    try:
        host_id = UUID(host_id_str)
    except ValueError:
        raise AuthenticationError("Invalid token payload")

    # Fetch host from database
    result = await db.execute(
        select(Host).where(
            Host.id == host_id,
            Host.deleted_at.is_(None)
        )
    )
    host = result.scalar_one_or_none()

    if not host:
        raise AuthenticationError("Host not found")

    return host


# =============================================================================
# Guest Authentication Dependencies
# =============================================================================

async def get_current_guest_session(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    needs_guest_token: Annotated[str | None, Cookie(alias="needs_guest_token")] = None,
    authorization: Annotated[str | None, Header()] = None,
) -> GuestSession:
    """
    Get the currently authenticated guest session from cookie.

    Token can be provided via:
    - HttpOnly cookie named 'needs_guest_token' (preferred)
    - Authorization header: 'Bearer <token>'

    Raises:
        AuthenticationError: If no valid session or session expired
    """
    token = None

    # Try cookie first
    if needs_guest_token:
        token = needs_guest_token
    # Then try Authorization header
    elif authorization and authorization.startswith("Bearer "):
        token = authorization[7:]

    if not token:
        raise AuthenticationError("Not authenticated")

    # Decode and validate token
    payload = decode_jwt_token(token)
    if not payload:
        raise AuthenticationError("Session expired")

    # Verify token type
    if payload.get("type") != "guest":
        raise AuthenticationError("Invalid session token")

    # Extract session ID from token
    session_id_str = payload.get("sub")
    if not session_id_str:
        raise AuthenticationError("Invalid session token")

    try:
        session_id = UUID(session_id_str)
    except ValueError:
        raise AuthenticationError("Invalid session token")

    # Fetch session from database
    result = await db.execute(
        select(GuestSession).where(
            GuestSession.id == session_id,
            GuestSession.status == "active"
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise AuthenticationError("Session not found or expired")

    # Check if session is still active
    if not session.is_active:
        raise AuthenticationError("Session has expired")

    return session


# =============================================================================
# Resource Ownership Dependencies (Tenant Isolation)
# =============================================================================

async def get_owned_property(
    property_id: UUID,
    current_host: Annotated[Host, Depends(get_current_host)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Property:
    """
    Get property only if owned by current host.

    This enforces tenant isolation - hosts can only access their own properties.

    Raises:
        NotFoundError: If property doesn't exist or belongs to another host
    """
    result = await db.execute(
        select(Property).where(
            Property.id == property_id,
            Property.host_id == current_host.id,  # CRITICAL: Tenant isolation
            Property.deleted_at.is_(None)
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise NotFoundError("Property not found")

    return prop


async def get_property_for_guest(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_session: Annotated[GuestSession, Depends(get_current_guest_session)],
) -> Property:
    """
    Get property for the current guest session.

    Guests can only access the property associated with their session.

    Raises:
        NotFoundError: If property not found
    """
    result = await db.execute(
        select(Property).where(
            Property.id == current_session.property_id,
            Property.deleted_at.is_(None)
        )
    )
    prop = result.scalar_one_or_none()

    if not prop:
        raise NotFoundError("Property not found")

    return prop


# =============================================================================
# Type Aliases for Clean Route Signatures
# =============================================================================

# Database session
DbSession = Annotated[AsyncSession, Depends(get_db)]

# Host authentication
CurrentHost = Annotated[Host, Depends(get_current_host)]

# Guest authentication
CurrentGuestSession = Annotated[GuestSession, Depends(get_current_guest_session)]

# Property with ownership verification
OwnedProperty = Annotated[Property, Depends(get_owned_property)]
