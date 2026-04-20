"""Resend Email API Integration."""

from config import settings


def get_resend_client():
    if settings.is_development:
        from integrations.resend.mock import MockResendClient
        return MockResendClient()
    from integrations.resend.client import ResendClient
    return ResendClient()
