"""Mock Resend Client - logs emails to console."""

import structlog

logger = structlog.get_logger()


class MockResendClient:
    async def send_email(
        self,
        to: str,
        subject: str,
        html: str,
    ) -> dict:
        logger.info(
            "mock_email_sent",
            to=to,
            subject=subject,
            html_length=len(html),
        )
        return {
            "id": "mock_email_id",
            "to": to,
            "subject": subject,
        }
