"""Cloudflare R2 Storage Integration."""

from config import settings


def get_r2_client():
    if settings.is_development:
        from integrations.r2.mock import MockR2Client
        return MockR2Client()
    from integrations.r2.client import R2Client
    return R2Client()
