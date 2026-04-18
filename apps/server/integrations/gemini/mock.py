"""
Mock Gemini Client for development.

Returns predictable responses for testing.
"""

import random
from typing import Any


class MockGeminiClient:
    """Mock Gemini client for development and testing."""

    async def generate_response(
        self,
        question: str,
        context: list[dict[str, str]],
        property_info: dict[str, Any],
    ) -> dict[str, Any]:
        """Generate mock AI response."""
        # If we have context, use it
        if context:
            answer = context[0].get("answer", "I don't have specific information about that.")
            confidence = 85
        else:
            answer = "I don't have specific information about that. Would you like me to connect you with your host?"
            confidence = 40

        return {
            "response": answer,
            "confidence": confidence,
        }

    async def generate_embedding(self, text: str) -> list[float]:
        """Generate mock embedding vector (768 dimensions)."""
        # Generate deterministic mock embedding based on text hash
        import hashlib
        hash_bytes = hashlib.sha256(text.encode()).digest()

        # Use hash to seed random for reproducible embeddings
        random.seed(int.from_bytes(hash_bytes[:8], 'big'))
        embedding = [random.gauss(0, 1) for _ in range(768)]

        # Normalize
        magnitude = sum(x**2 for x in embedding) ** 0.5
        return [x / magnitude for x in embedding]

    async def classify_message(self, message: str) -> dict[str, Any]:
        """Classify message based on keywords."""
        message_lower = message.lower()

        # Emergency detection
        emergency_keywords = ["fire", "gas leak", "flood", "medical", "emergency", "help", "911"]
        if any(kw in message_lower for kw in emergency_keywords):
            return {"category": "emergency", "confidence": 95}

        # Host request
        host_keywords = ["speak to host", "contact host", "talk to host", "human"]
        if any(kw in message_lower for kw in host_keywords):
            return {"category": "host_request", "confidence": 90}

        # Recommendation request
        recommendation_keywords = ["restaurant", "cafe", "bar", "where can i", "recommend", "suggestion"]
        if any(kw in message_lower for kw in recommendation_keywords):
            return {"category": "recommendation_request", "confidence": 85}

        # Complaint
        complaint_keywords = ["broken", "not working", "dirty", "complaint", "problem", "issue"]
        if any(kw in message_lower for kw in complaint_keywords):
            return {"category": "complaint", "confidence": 80}

        # Default to property question
        return {"category": "property_question", "confidence": 70}
