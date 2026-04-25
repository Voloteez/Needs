"""
AI Guide Generation endpoints.

POST /v1/ai/generate-guide   → Generate complete guide from property data
POST /v1/ai/regenerate       → Regenerate a single section
POST /v1/ai/review-guide    → Scan guide content for issues (nonsense, off, missing)
"""

import json
import logging
import re

from fastapi import APIRouter, HTTPException

from schemas.ai import (
    AIGenerationRequest,
    AIGenerationResponse,
    RegenerateSectionRequest,
    RegenerateSectionResponse,
    ReviewGuideRequest,
    ReviewGuideResponse,
    ReviewGuideIssue,
    ReviewGuideModule,
)
from services.guide_generator import GuideGeneratorService

logger = logging.getLogger(__name__)

router = APIRouter()

# Shared service instances (real + fallback mock)
_generator = GuideGeneratorService()
_mock_generator: GuideGeneratorService | None = None


def _get_mock_generator() -> GuideGeneratorService:
    """Lazy-init a mock-backed generator for fallback."""
    global _mock_generator
    if _mock_generator is None:
        from integrations.anthropic.mock import MockAnthropicClient
        _mock_generator = GuideGeneratorService()
        _mock_generator.client = MockAnthropicClient()
    return _mock_generator


@router.post("/generate-guide", response_model=AIGenerationResponse)
async def generate_guide(request: AIGenerationRequest):
    """
    Generate a complete guest guide using AI.

    Takes property details, host info, and preferences.
    Returns structured sections, template suggestion, colors, and module data.
    Falls back to mock AI if the real API is unavailable (e.g. no credits).
    """
    try:
        result = await _generator.generate(request)
        return result
    except Exception as e:
        logger.warning("Real AI failed, falling back to mock: %s", e)
        try:
            result = await _get_mock_generator().generate(request)
            return result
        except Exception as fallback_err:
            logger.error("Mock fallback also failed", extra={"error": str(fallback_err)})
            raise HTTPException(
                status_code=500,
                detail=f"Guide generation failed: {str(e)}",
            )


@router.post("/regenerate", response_model=RegenerateSectionResponse)
async def regenerate_section(request: RegenerateSectionRequest):
    """
    Regenerate a single guide section.

    Useful for re-rolling content the host doesn't like.
    """
    valid_sections = {"welcome", "rules", "checkin", "checkout", "manual"}
    if request.section not in valid_sections:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid section. Must be one of: {', '.join(valid_sections)}",
        )

    try:
        context = {
            "property_name": request.property_name,
            "property_type": request.property_type,
            "description": request.description,
            "amenities": request.amenities,
            "house_rules": request.house_rules or "",
            "city": request.city,
            "country": request.country,
            "host_name": request.host_name,
            "vibe": request.vibe,
            "detail_level": request.detail_level,
            "hosting_style": request.hosting_style,
        }

        content = await _generator.regenerate_section(request.section, context)
        return RegenerateSectionResponse(section=request.section, content=content)
    except Exception as e:
        logger.error("Section regeneration failed", extra={"error": str(e)})
        raise HTTPException(
            status_code=500,
            detail=f"Section regeneration failed: {str(e)}",
        )


def _flatten_modules_for_review(modules: list[ReviewGuideModule]) -> str:
    """Turn modules into a single text block for AI analysis."""
    lines = []
    for m in modules:
        mid = m.id if hasattr(m, "id") else ""
        data = m.data if hasattr(m, "data") else {}
        if not mid:
            continue
        lines.append(f"\n--- Module: {mid} ---")
        if isinstance(data, dict):
            for key, val in data.items():
                if val is None or (isinstance(val, str) and not val.strip()):
                    continue
                if isinstance(val, str):
                    lines.append(f"  {key}: {val[:2000]}{'...' if len(val) > 2000 else ''}")
                elif isinstance(val, (list, dict)):
                    lines.append(f"  {key}: [structured data]")
                else:
                    lines.append(f"  {key}: {val}")
    return "\n".join(lines).strip() if lines else ""


@router.post("/review-guide", response_model=ReviewGuideResponse)
async def review_guide(request: ReviewGuideRequest):
    """
    Scan every paragraph of the guide for sentences that don't make sense,
    elements that are off, missing elements, placeholders, etc.
    Called after the host has finished answering all questions.
    """
    if not request.modules:
        return ReviewGuideResponse(issues=[])

    try:
        from integrations.gemini import get_gemini_client

        client = get_gemini_client()
        text = _flatten_modules_for_review(request.modules)

        prompt = f"""You are reviewing a vacation rental guest guide that the host has just filled in.
Analyze the following guide content section by section.

Guide content:
{text}

Find and list issues in this guide. For each issue provide:
1. type: one of "nonsense" (sentence that doesn't make sense), "off" (wrong or inconsistent info), "missing" (obvious missing element), "placeholder" (unfilled [PLACEHOLDER] or generic text), "other"
2. location: module id and field, e.g. "welcome-message.message" or "wifi.networkName"
3. excerpt: the problematic sentence or a short description of what's wrong/missing (one line)
4. suggestion: one short line on how to fix it

If the guide looks good and you find no issues, return an empty list.
Return ONLY a JSON object with this exact shape: {{"issues": [{{"type": "...", "location": "...", "excerpt": "...", "suggestion": "..."}}]}}
No markdown, no code block wrapper, no extra text."""

        raw = await client.generate_content(prompt, max_tokens=2048)

        # Parse JSON from response
        raw_clean = raw.strip()
        if raw_clean.startswith("```"):
            raw_clean = re.sub(r"^```(?:json)?\s*", "", raw_clean)
            raw_clean = re.sub(r"\s*```$", "", raw_clean)
        raw_clean = raw_clean.strip()

        try:
            out = json.loads(raw_clean)
            issues_list = out.get("issues") or []
            issues = [
                ReviewGuideIssue(
                    type=str(i.get("type", "other"))[:50],
                    location=str(i.get("location", ""))[:200],
                    excerpt=str(i.get("excerpt", ""))[:500],
                    suggestion=str(i.get("suggestion", ""))[:500],
                )
                for i in issues_list
                if isinstance(i, dict)
            ]
            return ReviewGuideResponse(issues=issues)
        except (json.JSONDecodeError, TypeError, ValueError) as e:
            logger.warning("Review guide JSON parse failed: %s", e)
            return ReviewGuideResponse(issues=[])
    except Exception as e:
        logger.exception("Guide review failed")
        raise HTTPException(
            status_code=500,
            detail=f"Guide review failed: {str(e)}",
        )
