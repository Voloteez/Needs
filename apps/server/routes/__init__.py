"""
API v1 route modules.

Per 04-architecture.md Golden Repo Map.
"""

from routes.auth import router as auth_router
from routes.properties import router as properties_router
from routes.knowledge import router as knowledge_router
from routes.chat import router as chat_router
from routes.escalations import router as escalations_router
from routes.health import router as health_router
from routes.guest import router as guest_router
from routes.webhooks import router as webhooks_router
from routes.analytics import router as analytics_router
from routes.settings import router as settings_router
from routes.conversations import router as conversations_router
from routes.ws import router as ws_router
from routes.ai import router as ai_router
from routes.guides import router as guides_router

__all__ = [
    "auth_router",
    "properties_router",
    "knowledge_router",
    "chat_router",
    "escalations_router",
    "health_router",
    "guest_router",
    "webhooks_router",
    "analytics_router",
    "settings_router",
    "conversations_router",
    "ws_router",
    "ai_router",
    "guides_router",
]
