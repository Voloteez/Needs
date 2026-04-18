"""
Gemini API Client.

Real implementation for production use.
Per 05-integrations.md - Uses Google Gemini for AI chat and embeddings.
"""

import json
import logging
from typing import Any

import httpx

from config import settings

logger = logging.getLogger(__name__)


class GeminiError(Exception):
    """Base exception for Gemini API errors."""
    pass


class GeminiRateLimitError(GeminiError):
    """Rate limit exceeded."""
    pass


class GeminiServiceUnavailableError(GeminiError):
    """Gemini service unavailable."""
    pass


class GeminiContentBlockedError(GeminiError):
    """Content blocked by safety filters."""
    pass


class GeminiClient:
    """Gemini API client for AI chat and embeddings."""

    BASE_URL = "https://generativelanguage.googleapis.com/v1beta"
    MODEL = "gemini-1.5-flash"
    EMBEDDING_MODEL = "embedding-001"

    # Generation config per spec
    GENERATION_CONFIG = {
        "temperature": 0.3,  # Lower = more consistent
        "topP": 0.8,
        "topK": 40,
        "maxOutputTokens": 1024,
    }

    # Safety settings
    SAFETY_SETTINGS = [
        {"category": "HARM_CATEGORY_HARASSMENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
        {"category": "HARM_CATEGORY_HATE_SPEECH", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
        {"category": "HARM_CATEGORY_SEXUALLY_EXPLICIT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
        {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_MEDIUM_AND_ABOVE"},
    ]

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not configured")

    async def _make_request(
        self,
        endpoint: str,
        payload: dict[str, Any],
        timeout: float = 30.0,
    ) -> dict[str, Any]:
        """Make a request to the Gemini API."""
        url = f"{self.BASE_URL}/{endpoint}?key={self.api_key}"

        async with httpx.AsyncClient(timeout=timeout) as client:
            try:
                response = await client.post(
                    url,
                    json=payload,
                    headers={"Content-Type": "application/json"},
                )

                if response.status_code == 429:
                    raise GeminiRateLimitError("Gemini rate limit exceeded")
                elif response.status_code == 503:
                    raise GeminiServiceUnavailableError("Gemini service unavailable")
                elif response.status_code >= 400:
                    error_text = response.text
                    if "blocked" in error_text.lower():
                        raise GeminiContentBlockedError("Content blocked by safety filters")
                    raise GeminiError(f"Gemini API error {response.status_code}: {error_text}")

                return response.json()

            except httpx.TimeoutException:
                raise GeminiServiceUnavailableError("Gemini request timed out")
            except httpx.RequestError as e:
                raise GeminiServiceUnavailableError(f"Gemini connection error: {e}")

    async def generate_response(
        self,
        question: str,
        context: list[dict[str, str]],
        property_info: dict[str, Any],
    ) -> dict[str, Any]:
        """
        Generate AI response to guest question.

        Args:
            question: Guest's question
            context: List of relevant knowledge items with 'question' and 'answer' keys
            property_info: Property details including 'name', 'city', 'country'

        Returns:
            { response: str, confidence: int }
        """
        # Build knowledge context
        knowledge_text = ""
        if context:
            knowledge_items = []
            for i, item in enumerate(context, 1):
                q = item.get("question", "")
                a = item.get("answer", "")
                if q and a:
                    knowledge_items.append(f"Q{i}: {q}\nA{i}: {a}")
            knowledge_text = "\n\n".join(knowledge_items)

        property_name = property_info.get("name", "the property")
        property_city = property_info.get("city", "")
        property_country = property_info.get("country", "")

        location = f"{property_city}, {property_country}".strip(", ")

        # Build the prompt per spec
        prompt = f"""You are a helpful AI assistant for guests staying at a vacation rental.

Property: {property_name}
Location: {location}

Available information:
{knowledge_text if knowledge_text else "No specific information provided."}

Guest question: {question}

Instructions:
1. Answer ONLY using the information provided above
2. If the information doesn't contain the answer, say "I don't have that information, but I can connect you with the host."
3. Be friendly and concise
4. NEVER invent information about the property
5. NEVER promise anything on behalf of the host

Respond in JSON format: {{"response": "your answer", "confidence": 0-100}}
The confidence should reflect how certain you are that your answer is correct based on the provided information."""

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": self.GENERATION_CONFIG,
            "safetySettings": self.SAFETY_SETTINGS,
        }

        try:
            result = await self._make_request(
                f"models/{self.MODEL}:generateContent",
                payload,
            )

            # Extract text from response
            candidates = result.get("candidates", [])
            if not candidates:
                return {"response": "I'm having trouble processing that. Let me connect you with the host.", "confidence": 0}

            content = candidates[0].get("content", {})
            parts = content.get("parts", [])
            if not parts:
                return {"response": "I'm having trouble processing that. Let me connect you with the host.", "confidence": 0}

            text = parts[0].get("text", "")

            # Try to parse JSON response
            try:
                # Clean up the response (might have markdown code blocks)
                text = text.strip()
                if text.startswith("```json"):
                    text = text[7:]
                if text.startswith("```"):
                    text = text[3:]
                if text.endswith("```"):
                    text = text[:-3]
                text = text.strip()

                parsed = json.loads(text)
                return {
                    "response": parsed.get("response", text),
                    "confidence": min(100, max(0, int(parsed.get("confidence", 50)))),
                }
            except (json.JSONDecodeError, ValueError):
                # If JSON parsing fails, return the raw text with medium confidence
                return {"response": text, "confidence": 50}

        except GeminiError:
            raise
        except Exception as e:
            logger.error(f"Gemini generate_response error: {e}")
            raise GeminiError(f"Failed to generate response: {e}")

    async def generate_embedding(self, text: str) -> list[float]:
        """
        Generate embedding vector for text.

        Uses embedding-001 model.

        Args:
            text: Text to embed

        Returns:
            768-dimensional embedding vector
        """
        payload = {
            "model": f"models/{self.EMBEDDING_MODEL}",
            "content": {"parts": [{"text": text}]},
        }

        try:
            result = await self._make_request(
                f"models/{self.EMBEDDING_MODEL}:embedContent",
                payload,
            )

            embedding = result.get("embedding", {}).get("values", [])
            if not embedding:
                raise GeminiError("No embedding returned")

            return embedding

        except GeminiError:
            raise
        except Exception as e:
            logger.error(f"Gemini generate_embedding error: {e}")
            raise GeminiError(f"Failed to generate embedding: {e}")

    async def classify_message(self, message: str) -> dict[str, Any]:
        """
        Classify a guest message.

        Categories:
        - property_question: Question about the property
        - recommendation_request: Request for local recommendations
        - emergency: Safety concern or emergency situation
        - host_request: Guest wants to speak with host
        - complaint: Guest expressing dissatisfaction
        - other: Anything else

        Returns:
            { category: str, confidence: int }
        """
        prompt = f"""Classify this guest message into one of these categories:
- property_question: Question about the property (amenities, rules, how things work)
- recommendation_request: Request for local recommendations (restaurants, activities)
- emergency: Safety concern or emergency situation
- host_request: Guest wants to speak with the host directly
- complaint: Guest expressing dissatisfaction
- other: Anything else

Guest message: {message}

Respond in JSON format: {{"category": "category_name", "confidence": 0-100}}"""

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                **self.GENERATION_CONFIG,
                "maxOutputTokens": 100,
            },
            "safetySettings": self.SAFETY_SETTINGS,
        }

        try:
            result = await self._make_request(
                f"models/{self.MODEL}:generateContent",
                payload,
            )

            candidates = result.get("candidates", [])
            if not candidates:
                return {"category": "other", "confidence": 50}

            content = candidates[0].get("content", {})
            parts = content.get("parts", [])
            if not parts:
                return {"category": "other", "confidence": 50}

            text = parts[0].get("text", "").strip()

            # Parse JSON
            try:
                if text.startswith("```"):
                    text = text.split("```")[1]
                    if text.startswith("json"):
                        text = text[4:]
                text = text.strip()

                parsed = json.loads(text)
                category = parsed.get("category", "other")
                valid_categories = [
                    "property_question",
                    "recommendation_request",
                    "emergency",
                    "host_request",
                    "complaint",
                    "other",
                ]
                if category not in valid_categories:
                    category = "other"

                return {
                    "category": category,
                    "confidence": min(100, max(0, int(parsed.get("confidence", 50)))),
                }
            except (json.JSONDecodeError, ValueError):
                # Fallback: try to extract category from text
                text_lower = text.lower()
                for cat in ["emergency", "property_question", "recommendation_request", "host_request", "complaint"]:
                    if cat in text_lower:
                        return {"category": cat, "confidence": 60}
                return {"category": "other", "confidence": 50}

        except GeminiError:
            raise
        except Exception as e:
            logger.error(f"Gemini classify_message error: {e}")
            raise GeminiError(f"Failed to classify message: {e}")

    async def generate_questions(
        self,
        property_data: dict[str, Any],
    ) -> list[str]:
        """
        Generate common guest questions for a property.

        Used to bootstrap the knowledge base.

        Args:
            property_data: Property details

        Returns:
            List of question strings
        """
        property_name = property_data.get("name", "property")
        property_type = property_data.get("type", "vacation rental")
        city = property_data.get("city", "")
        country = property_data.get("country", "")
        bedrooms = property_data.get("bedrooms", "")
        amenities = ", ".join(property_data.get("amenities", [])[:10])
        house_rules = property_data.get("house_rules", "")

        prompt = f"""You are helping a vacation rental host prepare their property for guests.

Property details:
- Name: {property_name}
- Type: {property_type}
- Location: {city}, {country}
- Bedrooms: {bedrooms}
- Amenities: {amenities}
- House rules: {house_rules[:500] if house_rules else "Not specified"}

Generate a list of 10-15 questions guests commonly ask about this type of property.
Focus on:
1. Check-in/check-out logistics
2. WiFi and connectivity
3. Kitchen and appliances
4. Heating/cooling
5. Parking
6. Local area basics

Return as a JSON array of question strings."""

        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                **self.GENERATION_CONFIG,
                "maxOutputTokens": 2048,
            },
            "safetySettings": self.SAFETY_SETTINGS,
        }

        try:
            result = await self._make_request(
                f"models/{self.MODEL}:generateContent",
                payload,
            )

            candidates = result.get("candidates", [])
            if not candidates:
                return self._default_questions()

            content = candidates[0].get("content", {})
            parts = content.get("parts", [])
            if not parts:
                return self._default_questions()

            text = parts[0].get("text", "").strip()

            # Parse JSON array
            try:
                if text.startswith("```"):
                    text = text.split("```")[1]
                    if text.startswith("json"):
                        text = text[4:]
                text = text.strip()

                questions = json.loads(text)
                if isinstance(questions, list):
                    return [q for q in questions if isinstance(q, str)][:15]
            except (json.JSONDecodeError, ValueError):
                pass

            return self._default_questions()

        except GeminiError:
            raise
        except Exception as e:
            logger.error(f"Gemini generate_questions error: {e}")
            return self._default_questions()

    def _default_questions(self) -> list[str]:
        """Return default questions if generation fails."""
        return [
            "What is the WiFi password?",
            "What time is check-in/check-out?",
            "How does the heating/AC work?",
            "Where can I park?",
            "What are the house rules?",
            "How do I use the washing machine?",
            "Is there a coffee maker?",
            "What's the best way to get to the property?",
            "Are there any good restaurants nearby?",
            "Where is the nearest grocery store?",
        ]

    async def generate_content(self, prompt: str, max_tokens: int = 2048) -> str:
        """
        Send a prompt and return the raw text response.
        Used for guide review and other custom prompts.
        """
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                **self.GENERATION_CONFIG,
                "maxOutputTokens": max_tokens,
            },
            "safetySettings": self.SAFETY_SETTINGS,
        }
        result = await self._make_request(
            f"models/{self.MODEL}:generateContent",
            payload,
        )
        candidates = result.get("candidates", [])
        if not candidates:
            return ""
        content = candidates[0].get("content", {})
        parts = content.get("parts", [])
        if not parts:
            return ""
        return (parts[0].get("text", "") or "").strip()
