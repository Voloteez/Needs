"""
WebSocket API Routes.

Provides real-time connections for:
- Host dashboard notifications
- Guest chat updates
"""

import logging
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from core.database import AsyncSessionLocal
from core.security import decode_jwt_token
from jobs.websocket import (
    manager,
    websocket_guest_handler,
    websocket_host_handler,
)
from models.guest_session import GuestSession
from models.host import Host
from models.property import Property

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ws", tags=["websocket"])


async def verify_host_token(token: str) -> UUID | None:
    """Verify host JWT token and return host_id."""
    try:
        payload = decode_jwt_token(token)
        if payload is None:
            return None
        host_id = payload.get("sub")
        if host_id:
            return UUID(str(host_id))
    except Exception as e:
        logger.warning(f"Invalid host token: {e}")
    return None


async def verify_guest_token(token: str, db: AsyncSession) -> UUID | None:
    """Verify guest JWT token and return session_id."""
    try:
        payload = decode_jwt_token(token)
        if payload is None:
            return None
        session_id = payload.get("session_id")
        if session_id:
            # Verify session exists and is active
            result = await db.execute(
                select(GuestSession).where(
                    and_(
                        GuestSession.id == UUID(session_id),
                        GuestSession.status == "active",
                    )
                )
            )
            session = result.scalar_one_or_none()
            if session:
                return session.id
    except Exception as e:
        logger.warning(f"Invalid guest token: {e}")
    return None


@router.websocket("/host")
async def websocket_host(
    websocket: WebSocket,
    token: str = Query(..., description="JWT authentication token"),
):
    """
    WebSocket endpoint for host dashboard.

    Connect with: ws://localhost:8000/v1/ws/host?token=<jwt_token>

    Events received:
    - new_message: New guest message received
    - escalation: New escalation created
    - new_review: New guest review received

    Events to send:
    - ping: Keep-alive (receives pong response)
    - subscribe: Subscribe to specific events (optional)
    """
    # Verify token
    host_id = await verify_host_token(token)
    if not host_id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # Handle connection
    await websocket_host_handler(websocket, host_id)


@router.websocket("/guest")
async def websocket_guest(
    websocket: WebSocket,
    token: str = Query(..., description="Guest session JWT token"),
):
    """
    WebSocket endpoint for guest chat.

    Connect with: ws://localhost:8000/v1/ws/guest?token=<guest_jwt_token>

    Events received:
    - ai_response: AI response to guest message
    - host_response: Host response to guest

    Events to send:
    - ping: Keep-alive (receives pong response)
    """
    # Get database session for verification
    async with AsyncSessionLocal() as db:
        session_id = await verify_guest_token(token, db)

    if not session_id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # Handle connection
    await websocket_guest_handler(websocket, session_id)


@router.get("/stats")
async def websocket_stats():
    """
    Get WebSocket connection statistics.

    For monitoring and debugging.
    """
    return {"data": manager.get_stats()}
