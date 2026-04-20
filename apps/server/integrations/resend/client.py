"""
Resend Email API Client.

Real implementation for production use.
Per 05-integrations.md - Emergency notification emails when WebSocket unreachable.
"""

import logging
from typing import Any

import httpx

from config import settings

logger = logging.getLogger(__name__)


class ResendError(Exception):
    """Base exception for Resend API errors."""
    pass


class ResendRateLimitError(ResendError):
    """Rate limit exceeded."""
    pass


class ResendClient:
    """Resend email API client."""

    BASE_URL = "https://api.resend.com"
    EMAILS_PER_MONTH = 3000
    EMAILS_PER_DAY = 100

    def __init__(self):
        self.api_key = settings.RESEND_API_KEY
        self.from_email = settings.RESEND_FROM_EMAIL
        if not self.api_key:
            raise ValueError("RESEND_API_KEY not configured")

    async def _make_request(
        self,
        endpoint: str,
        payload: dict[str, Any],
        timeout: float = 15.0,
    ) -> dict[str, Any]:
        """Make a request to the Resend API."""
        url = f"{self.BASE_URL}/{endpoint}"

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                response = await client.post(
                    url,
                    json=payload,
                    headers=headers,
                )

                if response.status_code == 429:
                    raise ResendRateLimitError("Resend rate limit exceeded")
                elif response.status_code >= 400:
                    raise ResendError(f"Resend API error {response.status_code}: {response.text}")

                return response.json()

            except httpx.TimeoutException:
                raise ResendError("Resend request timed out")
            except httpx.RequestError as e:
                raise ResendError(f"Resend connection error: {e}")

    async def send_email(
        self,
        to: str | list[str],
        subject: str,
        html: str,
        from_email: str | None = None,
        reply_to: str | None = None,
    ) -> dict[str, Any]:
        """
        Send an email via Resend.

        Args:
            to: Recipient email(s)
            subject: Email subject
            html: HTML content
            from_email: Sender email (defaults to settings)
            reply_to: Reply-to address

        Returns:
            API response with email ID
        """
        payload = {
            "from": from_email or self.from_email,
            "to": [to] if isinstance(to, str) else to,
            "subject": subject,
            "html": html,
        }

        if reply_to:
            payload["reply_to"] = reply_to

        try:
            result = await self._make_request("emails", payload)
            logger.info(f"Email sent successfully: {result.get('id')}")
            return result

        except ResendError:
            raise
        except Exception as e:
            logger.error(f"Resend send_email error: {e}")
            raise ResendError(f"Failed to send email: {e}")

    async def send_emergency_email(
        self,
        to_email: str,
        property_name: str,
        guest_name: str,
        message: str,
        dashboard_url: str,
    ) -> bool:
        """
        Send an emergency notification email to a host.

        Per 05-integrations.md - Used when WebSocket unreachable.

        Args:
            to_email: Host's email address
            property_name: Name of the property
            guest_name: Name of the guest
            message: Emergency message content
            dashboard_url: URL to the host dashboard

        Returns:
            True if sent successfully, False otherwise
        """
        subject = f"URGENT: Emergency at {property_name}"

        html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .alert {{ background: #fef2f2; border: 1px solid #dc2626; border-radius: 8px; padding: 20px; margin-bottom: 20px; }}
        .alert h1 {{ color: #dc2626; margin: 0 0 15px 0; font-size: 24px; }}
        .info {{ margin: 15px 0; }}
        .info strong {{ color: #374151; }}
        blockquote {{ background: #f9fafb; border-left: 4px solid #dc2626; padding: 15px; margin: 15px 0; font-style: italic; }}
        .button {{ display: inline-block; background: #dc2626; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin-top: 15px; }}
        .footer {{ margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="alert">
            <h1>Emergency Alert</h1>
            <div class="info">
                <p><strong>Property:</strong> {property_name}</p>
                <p><strong>Guest:</strong> {guest_name}</p>
            </div>
            <p><strong>Message:</strong></p>
            <blockquote>{message}</blockquote>
            <a href="{dashboard_url}" class="button">View in Dashboard</a>
        </div>
        <div class="footer">
            <p>This is an automated emergency notification from NEEDS.</p>
            <p>Please respond to your guest as soon as possible.</p>
        </div>
    </div>
</body>
</html>
"""

        try:
            await self.send_email(
                to=to_email,
                subject=subject,
                html=html,
            )
            return True

        except ResendError as e:
            logger.error(f"Failed to send emergency email: {e}")
            return False

    async def send_escalation_email(
        self,
        to_email: str,
        property_name: str,
        guest_name: str,
        message: str,
        category: str,
        dashboard_url: str,
    ) -> bool:
        """
        Send an escalation notification email to a host.

        Used when AI cannot answer a guest question.

        Args:
            to_email: Host's email address
            property_name: Name of the property
            guest_name: Name of the guest
            message: Guest's message
            category: Escalation category
            dashboard_url: URL to the host dashboard

        Returns:
            True if sent successfully, False otherwise
        """
        subject = f"Guest Question Needs Your Help - {property_name}"

        html = f"""
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #f3f4f6; border-radius: 8px; padding: 20px; margin-bottom: 20px; }}
        .header h1 {{ color: #1f2937; margin: 0 0 10px 0; font-size: 20px; }}
        .info {{ margin: 15px 0; }}
        .info strong {{ color: #374151; }}
        blockquote {{ background: #f9fafb; border-left: 4px solid #3b82f6; padding: 15px; margin: 15px 0; }}
        .category {{ display: inline-block; background: #dbeafe; color: #1d4ed8; padding: 4px 12px; border-radius: 4px; font-size: 14px; }}
        .button {{ display: inline-block; background: #3b82f6; color: white; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; margin-top: 15px; }}
        .footer {{ margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 14px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>A guest needs your help</h1>
            <span class="category">{category}</span>
        </div>
        <div class="info">
            <p><strong>Property:</strong> {property_name}</p>
            <p><strong>Guest:</strong> {guest_name}</p>
        </div>
        <p><strong>Guest's message:</strong></p>
        <blockquote>{message}</blockquote>
        <a href="{dashboard_url}" class="button">Respond Now</a>
        <div class="footer">
            <p>Our AI wasn't confident enough to answer this question.</p>
            <p>Your response will help train the AI for future guests.</p>
        </div>
    </div>
</body>
</html>
"""

        try:
            await self.send_email(
                to=to_email,
                subject=subject,
                html=html,
            )
            return True

        except ResendError as e:
            logger.error(f"Failed to send escalation email: {e}")
            return False
