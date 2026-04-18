"""
Anthropic Claude Integration for guide generation.

Uses Claude to generate complete guest guides from property data.
"""

from config import settings


def get_anthropic_client():
    """Get Anthropic client (mock in development, real in production)."""
    if settings.is_development and not settings.ANTHROPIC_API_KEY:
        from integrations.anthropic.mock import MockAnthropicClient
        return MockAnthropicClient()
    from integrations.anthropic.client import AnthropicClient
    return AnthropicClient()
