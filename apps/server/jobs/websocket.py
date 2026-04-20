"""
WebSocket Manager for Real-Time Updates.

Handles:
- Host notifications (new messages, escalations, reviews)
- Guest chat real-time updates
- Connection management with authentication
"""

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import WebSocket, WebSocketDisconnect, status

logger = logging.getLogger(__name__)


class ConnectionManager:
    """
    Manages WebSocket connections for real-time updates.

    Connections are organized by:
    - Host ID: For host dashboard notifications
    - Guest Session ID: For guest chat updates
    """

    def __init__(self):
        # Host connections: host_id -> list of websockets
        self.host_connections: dict[str, list[WebSocket]] = {}

        # Guest session connections: session_id -> list of websockets
        self.guest_connections: dict[str, list[WebSocket]] = {}

        # All active connections for monitoring
        self.active_connections: set[WebSocket] = set()

    async def connect_host(self, websocket: WebSocket, host_id: UUID) -> None:
        """Accept a new host WebSocket connection."""
        await websocket.accept()

        host_key = str(host_id)
        if host_key not in self.host_connections:
            self.host_connections[host_key] = []

        self.host_connections[host_key].append(websocket)
        self.active_connections.add(websocket)

        logger.info(f"Host connected: {host_key} (total: {len(self.host_connections[host_key])})")

    async def connect_guest(self, websocket: WebSocket, session_id: UUID) -> None:
        """Accept a new guest WebSocket connection."""
        await websocket.accept()

        session_key = str(session_id)
        if session_key not in self.guest_connections:
            self.guest_connections[session_key] = []

        self.guest_connections[session_key].append(websocket)
        self.active_connections.add(websocket)

        logger.info(f"Guest connected: {session_key} (total: {len(self.guest_connections[session_key])})")

    def disconnect_host(self, websocket: WebSocket, host_id: UUID) -> None:
        """Remove a host WebSocket connection."""
        host_key = str(host_id)
        if host_key in self.host_connections:
            if websocket in self.host_connections[host_key]:
                self.host_connections[host_key].remove(websocket)
            if not self.host_connections[host_key]:
                del self.host_connections[host_key]

        self.active_connections.discard(websocket)
        logger.info(f"Host disconnected: {host_key}")

    def disconnect_guest(self, websocket: WebSocket, session_id: UUID) -> None:
        """Remove a guest WebSocket connection."""
        session_key = str(session_id)
        if session_key in self.guest_connections:
            if websocket in self.guest_connections[session_key]:
                self.guest_connections[session_key].remove(websocket)
            if not self.guest_connections[session_key]:
                del self.guest_connections[session_key]

        self.active_connections.discard(websocket)
        logger.info(f"Guest disconnected: {session_key}")

    async def send_to_host(self, host_id: UUID, message: dict[str, Any]) -> int:
        """
        Send a message to all connections for a specific host.

        Returns number of connections message was sent to.
        """
        host_key = str(host_id)
        if host_key not in self.host_connections:
            return 0

        sent_count = 0
        dead_connections = []

        for connection in self.host_connections[host_key]:
            try:
                await connection.send_json(message)
                sent_count += 1
            except Exception as e:
                logger.warning(f"Failed to send to host {host_key}: {e}")
                dead_connections.append(connection)

        # Clean up dead connections
        for conn in dead_connections:
            self.disconnect_host(conn, host_id)

        return sent_count

    async def send_to_guest_session(self, session_id: UUID, message: dict[str, Any]) -> int:
        """
        Send a message to all connections for a specific guest session.

        Returns number of connections message was sent to.
        """
        session_key = str(session_id)
        if session_key not in self.guest_connections:
            return 0

        sent_count = 0
        dead_connections = []

        for connection in self.guest_connections[session_key]:
            try:
                await connection.send_json(message)
                sent_count += 1
            except Exception as e:
                logger.warning(f"Failed to send to guest session {session_key}: {e}")
                dead_connections.append(connection)

        # Clean up dead connections
        for conn in dead_connections:
            self.disconnect_guest(conn, session_id)

        return sent_count

    async def broadcast_to_hosts(self, message: dict[str, Any]) -> int:
        """Broadcast a message to all connected hosts."""
        sent_count = 0
        for host_id in list(self.host_connections.keys()):
            sent_count += await self.send_to_host(UUID(host_id), message)
        return sent_count

    def get_stats(self) -> dict[str, Any]:
        """Get connection statistics."""
        return {
            "total_connections": len(self.active_connections),
            "host_connections": sum(len(conns) for conns in self.host_connections.values()),
            "guest_connections": sum(len(conns) for conns in self.guest_connections.values()),
            "unique_hosts": len(self.host_connections),
            "unique_guest_sessions": len(self.guest_connections),
        }


# Global connection manager
manager = ConnectionManager()


# =============================================================================
# Notification Helpers
# =============================================================================


async def notify_host_new_message(
    host_id: UUID,
    session_id: UUID,
    guest_name: str,
    property_name: str,
    message_preview: str,
) -> bool:
    """
    Notify host of a new guest message.

    Returns True if notification was sent to at least one connection.
    """
    message = {
        "type": "new_message",
        "data": {
            "session_id": str(session_id),
            "guest_name": guest_name,
            "property_name": property_name,
            "message_preview": message_preview[:100],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    sent = await manager.send_to_host(host_id, message)
    return sent > 0


async def notify_host_escalation(
    host_id: UUID,
    escalation_id: UUID,
    session_id: UUID,
    guest_name: str,
    property_name: str,
    reason: str,
    trigger_message: str,
) -> bool:
    """
    Notify host of a new escalation.

    Returns True if notification was sent to at least one connection.
    """
    message = {
        "type": "escalation",
        "data": {
            "escalation_id": str(escalation_id),
            "session_id": str(session_id),
            "guest_name": guest_name,
            "property_name": property_name,
            "reason": reason,
            "trigger_message": trigger_message[:200],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    sent = await manager.send_to_host(host_id, message)
    return sent > 0


async def notify_host_new_review(
    host_id: UUID,
    property_id: UUID,
    property_name: str,
    rating: int,
    comment: str | None,
) -> bool:
    """
    Notify host of a new review.

    Returns True if notification was sent to at least one connection.
    """
    message = {
        "type": "new_review",
        "data": {
            "property_id": str(property_id),
            "property_name": property_name,
            "rating": rating,
            "comment": comment[:200] if comment else None,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    sent = await manager.send_to_host(host_id, message)
    return sent > 0


async def notify_guest_ai_response(
    session_id: UUID,
    message_id: UUID,
    content: str,
    confidence: int,
) -> bool:
    """
    Notify guest of an AI response.

    Returns True if notification was sent to at least one connection.
    """
    message = {
        "type": "ai_response",
        "data": {
            "message_id": str(message_id),
            "content": content,
            "confidence": confidence,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    sent = await manager.send_to_guest_session(session_id, message)
    return sent > 0


async def notify_guest_host_response(
    session_id: UUID,
    message_id: UUID,
    content: str,
) -> bool:
    """
    Notify guest of a host response.

    Returns True if notification was sent to at least one connection.
    """
    message = {
        "type": "host_response",
        "data": {
            "message_id": str(message_id),
            "content": content,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
    sent = await manager.send_to_guest_session(session_id, message)
    return sent > 0


# =============================================================================
# WebSocket Routes (to be added to main router)
# =============================================================================


async def websocket_host_handler(websocket: WebSocket, host_id: UUID) -> None:
    """
    Handle host WebSocket connections.

    Protocol:
    - Client connects with auth token
    - Server sends events: new_message, escalation, new_review
    - Client can send ping to keep alive
    """
    await manager.connect_host(websocket, host_id)

    try:
        while True:
            # Wait for client messages (heartbeat, etc.)
            data = await websocket.receive_text()

            try:
                message = json.loads(data)
                msg_type = message.get("type", "")

                if msg_type == "ping":
                    await websocket.send_json({"type": "pong"})
                elif msg_type == "subscribe":
                    # Could add subscription management here
                    await websocket.send_json({"type": "subscribed"})

            except json.JSONDecodeError:
                logger.warning(f"Invalid JSON from host {host_id}: {data}")

    except WebSocketDisconnect:
        manager.disconnect_host(websocket, host_id)
    except Exception as e:
        logger.error(f"WebSocket error for host {host_id}: {e}")
        manager.disconnect_host(websocket, host_id)


async def websocket_guest_handler(websocket: WebSocket, session_id: UUID) -> None:
    """
    Handle guest WebSocket connections.

    Protocol:
    - Client connects with session token
    - Server sends events: ai_response, host_response
    - Client can send messages (handled via REST API)
    """
    await manager.connect_guest(websocket, session_id)

    try:
        while True:
            data = await websocket.receive_text()

            try:
                message = json.loads(data)
                msg_type = message.get("type", "")

                if msg_type == "ping":
                    await websocket.send_json({"type": "pong"})

            except json.JSONDecodeError:
                logger.warning(f"Invalid JSON from guest session {session_id}: {data}")

    except WebSocketDisconnect:
        manager.disconnect_guest(websocket, session_id)
    except Exception as e:
        logger.error(f"WebSocket error for guest session {session_id}: {e}")
        manager.disconnect_guest(websocket, session_id)
