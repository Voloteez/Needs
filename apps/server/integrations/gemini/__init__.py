"""
Gemini AI Integration.

Per 04-architecture.md: Uses gemini-1.5-flash for chat, embedding-001 for embeddings.
"""

from config import settings


def get_gemini_client():
    """Get Gemini client (mock in development, real in production)."""
    if settings.is_development:
        from integrations.gemini.mock import MockGeminiClient
        return MockGeminiClient()
    from integrations.gemini.client import GeminiClient
    return GeminiClient()
