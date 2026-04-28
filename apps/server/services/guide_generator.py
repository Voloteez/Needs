"""
Guide Generator Service.

Orchestrates AI guide generation: calls Anthropic client,
formats results into the frontend-expected shape, and handles
module data mapping.
"""

import logging
from typing import Any

from integrations.anthropic import get_anthropic_client
from schemas.ai import (
    AIGenerationRequest,
    AIGenerationResponse,
    AIGenerationColors,
    AIGenerationCustomization,
    GeneratedSectionResponse,
)

logger = logging.getLogger(__name__)

# Sections that always need host input
SECTIONS_NEEDING_INPUT = {"checkin", "checkout", "manual"}

# Default placeholder detection
PLACEHOLDER_PATTERN = "["


class GuideGeneratorService:
    """Orchestrates full guide generation from property context."""

    def __init__(self):
        self.client = get_anthropic_client()

    async def generate(self, request: AIGenerationRequest) -> AIGenerationResponse:
        """
        Generate a complete guide from the request context.

        Calls Claude with property data and preferences,
        then maps the response into the frontend-expected format.
        """
        # Build context dict for the prompt
        prefs = request.preferences or AIGenerationRequest.model_fields["preferences"].default
        context = {
            "property_name": request.property_name,
            "property_type": request.property_type,
            "description": request.description,
            "amenities": request.amenities,
            "house_rules": request.house_rules or "",
            "city": request.location.city,
            "country": request.location.country,
            "host_name": request.host_name,
            "vibe": prefs.vibe if prefs else "friendly",
            "detail_level": prefs.detail_level if prefs else "standard",
            "hosting_style": prefs.hosting_style if prefs else "personal",
            "guest_profiles": prefs.guest_profile if prefs else [],
            "local_focus": prefs.local_focus if prefs else [],
        }

        # Call AI
        raw = await self.client.generate_guide(context)

        # Map into response shape
        sections = self._map_sections(raw)
        customization = self._map_customization(raw, request)
        enabled_modules, module_data = self._map_modules(raw, request)
        completeness_score = self._calculate_completeness(sections)

        return AIGenerationResponse(
            sections=sections,
            customization=customization,
            enabled_modules=enabled_modules,
            module_data=module_data,
            completeness_score=completeness_score,
        )

    async def regenerate_section(
        self, section: str, context: dict[str, Any]
    ) -> str:
        """Regenerate a single guide section."""
        return await self.client.regenerate_section(section, context)

    # --- Private helpers ---

    def _map_sections(self, raw: dict) -> list[GeneratedSectionResponse]:
        """Map raw Claude response into GeneratedSectionResponse list."""
        sections = []
        for section_id in ("welcome", "rules", "checkin", "checkout", "manual", "accommodation"):
            section_data = raw.get(section_id, {})
            content = section_data.get("content", "")
            confidence = section_data.get("confidence", 0.5)
            placeholders = section_data.get("placeholders", [])

            # Detect placeholders in content
            if not placeholders and PLACEHOLDER_PATTERN in content:
                # Extract [PLACEHOLDER] patterns
                import re
                placeholders = re.findall(r"\[([A-Z_]+)\]", content)

            needs_input = bool(placeholders) or section_id in SECTIONS_NEEDING_INPUT

            sections.append(GeneratedSectionResponse(
                section=section_id,
                content=content,
                confidence=confidence,
                needs_input=needs_input,
                placeholders=placeholders,
            ))

        return sections

    def _map_customization(
        self, raw: dict, request: AIGenerationRequest
    ) -> AIGenerationCustomization:
        """Map template and colors from Claude response."""
        colors_raw = raw.get("suggested_colors", {})
        template_id = raw.get("suggested_template", "modern-essential")

        # Validate template ID
        valid_templates = {
            "modern-essential", "warm-cozy", "minimalist",
            "classic-clean", "glass-grid",
        }
        if template_id not in valid_templates:
            template_id = "modern-essential"

        return AIGenerationCustomization(
            template_id=template_id,
            colors=AIGenerationColors(
                primary=colors_raw.get("primary", "220 65% 46%"),
                accent=colors_raw.get("accent", "28 80% 56%"),
                background=colors_raw.get("background", "0 0% 100%"),
            ),
            booklet_title=request.property_name,
            booklet_subtitle=f"Your home in {request.location.city}",
        )

    def _map_modules(
        self, raw: dict, request: AIGenerationRequest
    ) -> tuple[list[str], dict[str, dict]]:
        """Map AI output into module IDs and module data."""
        enabled_modules = ["welcome-message", "check-in", "check-out"]
        module_data: dict[str, dict] = {}

        # Welcome message
        welcome = raw.get("welcome", {})
        module_data["welcome-message"] = {
            "message": welcome.get("content", "Welcome to your stay!"),
        }

        # Check-in
        checkin = raw.get("checkin", {})
        module_data["check-in"] = {
            "time": "15:00",
            "instructions": checkin.get("content", ""),
        }

        # Check-out
        checkout = raw.get("checkout", {})
        checkout_content = checkout.get("content", "")
        tasks = [
            line.replace("\u25a1 ", "").strip()
            for line in checkout_content.split("\n")
            if line.strip().startswith("\u25a1")
        ]
        module_data["check-out"] = {
            "time": "11:00",
            "tasks": tasks or ["Strip beds", "Take out trash", "Lock doors"],
        }

        # Rules → practical-info
        rules = raw.get("rules", {})
        if rules.get("content"):
            enabled_modules.append("practical-info")
            module_data["practical-info"] = {
                "content": rules["content"],
            }

        # Amenity-based modules
        for amenity in request.amenities:
            a = amenity.lower()
            if "wifi" in a or "wi-fi" in a:
                if "wifi" not in enabled_modules:
                    enabled_modules.append("wifi")
                    module_data["wifi"] = {
                        "networkName": "[YOUR_WIFI_NETWORK]",
                        "password": "[YOUR_WIFI_PASSWORD]",
                    }

        return list(dict.fromkeys(enabled_modules)), module_data

    def _calculate_completeness(
        self, sections: list[GeneratedSectionResponse]
    ) -> int:
        """Calculate overall completeness score (0-100)."""
        if not sections:
            return 0
        needs_input_count = sum(1 for s in sections if s.needs_input)
        return round(((len(sections) - needs_input_count) / len(sections)) * 100)
