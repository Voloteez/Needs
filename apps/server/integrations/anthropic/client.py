"""
Anthropic Claude API Client.

Real implementation for guide generation.
Uses a single structured prompt for efficiency and consistency.
"""

import json
import logging
from typing import Any

import httpx

from config import settings
from integrations.anthropic.prompts import SYSTEM_PROMPT, build_full_guide_prompt

logger = logging.getLogger(__name__)

ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages"
MODEL = "claude-sonnet-4-5-20250929"


class AnthropicError(Exception):
    """Base exception for Anthropic API errors."""
    pass


class AnthropicRateLimitError(AnthropicError):
    """Rate limit exceeded."""
    pass


class AnthropicClient:
    """Anthropic Claude client for guide generation."""

    async def generate_guide(self, context: dict[str, Any]) -> dict[str, Any]:
        """
        Generate a complete guest guide using Claude.

        Args:
            context: Property details, host info, and preferences.

        Returns:
            Parsed JSON with sections, template, and colors.
        """
        prompt = build_full_guide_prompt(context)

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(
                    ANTHROPIC_API_URL,
                    headers={
                        "x-api-key": settings.ANTHROPIC_API_KEY,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json",
                    },
                    json={
                        "model": MODEL,
                        "max_tokens": 4096,
                        "system": SYSTEM_PROMPT,
                        "messages": [
                            {"role": "user", "content": prompt}
                        ],
                    },
                )

                if response.status_code == 429:
                    raise AnthropicRateLimitError("Rate limit exceeded. Please try again later.")

                if response.status_code != 200:
                    logger.error(
                        "Anthropic API error",
                        extra={"status": response.status_code, "body": response.text[:500]},
                    )
                    raise AnthropicError(f"API returned status {response.status_code}")

                data = response.json()
                content_text = data["content"][0]["text"]

                # Parse JSON from response (Claude may wrap in markdown code blocks)
                return self._parse_json_response(content_text)

            except httpx.TimeoutException:
                logger.error("Anthropic API timeout")
                raise AnthropicError("AI generation timed out. Please try again.")
            except (httpx.ConnectError, httpx.NetworkError) as e:
                logger.error("Anthropic API network error", extra={"error": str(e)})
                raise AnthropicError("Could not connect to AI service.")

    async def regenerate_section(
        self, section: str, context: dict[str, Any]
    ) -> str:
        """Regenerate a single section."""
        from integrations.anthropic.prompts import (
            build_welcome_prompt,
            build_rules_prompt,
            build_checkin_prompt,
            build_checkout_prompt,
            build_manual_prompt,
            build_accommodation_prompt,
        )

        prompt_builders = {
            "welcome": build_welcome_prompt,
            "rules": build_rules_prompt,
            "checkin": build_checkin_prompt,
            "checkout": build_checkout_prompt,
            "manual": build_manual_prompt,
            "accommodation": build_accommodation_prompt,
        }

        builder = prompt_builders.get(section)
        if not builder:
            raise ValueError(f"Unknown section: {section}")

        prompt = builder(context)

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                ANTHROPIC_API_URL,
                headers={
                    "x-api-key": settings.ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": MODEL,
                    "max_tokens": 2048,
                    "system": SYSTEM_PROMPT,
                    "messages": [
                        {"role": "user", "content": prompt}
                    ],
                },
            )

            if response.status_code != 200:
                raise AnthropicError(f"API returned status {response.status_code}")

            data = response.json()
            return data["content"][0]["text"]

    def _parse_json_response(self, text: str) -> dict[str, Any]:
        """Parse JSON from Claude's response, handling markdown code blocks."""
        # Strip markdown code block if present
        cleaned = text.strip()
        if cleaned.startswith("```"):
            # Remove first line (```json) and last line (```)
            lines = cleaned.split("\n")
            cleaned = "\n".join(lines[1:-1])

        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            logger.error("Failed to parse Claude JSON response", extra={"text": text[:500]})
            raise AnthropicError("AI returned invalid response format. Please try again.")
