"""
Chat service - handles guest chat functionality.
"""

import random
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.message import Message, MessageSender
from models.guest_session import GuestSession
from models.knowledge_item import KnowledgeItem
from schemas.chat import MessageCreate


class ChatError(Exception):
    """Base exception for chat operations."""
    pass


class SessionNotFoundError(ChatError):
    """Guest session not found or invalid."""
    pass


class SessionExpiredError(ChatError):
    """Guest session has expired."""
    pass


class ChatService:
    """Service for chat operations."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_session_by_access_code(self, access_code: str) -> GuestSession:
        """
        Get a guest session by access code.

        Args:
            access_code: The unique access code

        Returns:
            The guest session

        Raises:
            SessionNotFoundError: If session not found
            SessionExpiredError: If session has expired
        """
        result = await self.db.execute(
            select(GuestSession)
            .where(GuestSession.access_code == access_code)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise SessionNotFoundError(f"Session not found: {access_code}")

        # Check if expired
        now = datetime.now(timezone.utc)
        if session.expires_at.replace(tzinfo=timezone.utc) < now:
            raise SessionExpiredError("Session has expired")

        if session.status == "ended":
            raise SessionExpiredError("Session has ended")

        return session

    async def get_messages(
        self,
        session_id: UUID,
        limit: int = 50,
        before_id: UUID | None = None
    ) -> list[Message]:
        """
        Get messages for a session.

        Args:
            session_id: The guest session UUID
            limit: Maximum messages to return
            before_id: For pagination, get messages before this ID

        Returns:
            List of messages, newest first
        """
        query = (
            select(Message)
            .where(Message.guest_session_id == session_id)
            .order_by(Message.created_at.desc())
            .limit(limit)
        )

        if before_id:
            # Get the created_at of the reference message
            ref_result = await self.db.execute(
                select(Message.created_at).where(Message.id == before_id)
            )
            ref_time = ref_result.scalar_one_or_none()
            if ref_time:
                query = query.where(Message.created_at < ref_time)

        result = await self.db.execute(query)
        messages = list(result.scalars().all())

        # Return in chronological order
        return list(reversed(messages))

    async def send_message(
        self,
        session: GuestSession,
        message_data: MessageCreate
    ) -> tuple[Message, Message | None]:
        """
        Send a message from guest and get AI response.

        Args:
            session: The guest session
            message_data: The message content

        Returns:
            Tuple of (guest_message, ai_response)
        """
        # Create guest message
        guest_message = Message(
            guest_session_id=session.id,
            sender=MessageSender.GUEST,
            content=message_data.content,
        )
        self.db.add(guest_message)
        await self.db.flush()

        # Generate AI response
        ai_response = await self._generate_ai_response(session, message_data.content)

        if ai_response:
            self.db.add(ai_response)

        await self.db.commit()
        await self.db.refresh(guest_message)
        if ai_response:
            await self.db.refresh(ai_response)

        return guest_message, ai_response

    async def _generate_ai_response(
        self,
        session: GuestSession,
        question: str
    ) -> Message | None:
        """
        Generate an AI response based on knowledge base.

        This is a mock implementation. Will be replaced with real AI.

        Args:
            session: The guest session
            question: The guest's question

        Returns:
            AI message or None if escalating
        """
        # Search for relevant knowledge items
        knowledge_items = await self._search_knowledge(
            session.property_id,
            question
        )

        if knowledge_items:
            # Use the best matching item
            best_match = knowledge_items[0]

            # Simulate confidence based on match quality
            confidence = random.randint(75, 95)

            return Message(
                guest_session_id=session.id,
                sender=MessageSender.AI,
                content=best_match.answer,
                confidence=confidence,
                knowledge_item_ids=[str(best_match.id)],
            )

        # No match found - provide a helpful response
        return Message(
            guest_session_id=session.id,
            sender=MessageSender.AI,
            content=self._get_fallback_response(question),
            confidence=50,
            knowledge_item_ids=[],
        )

    async def _search_knowledge(
        self,
        property_id: UUID,
        question: str,
        limit: int = 3
    ) -> list[KnowledgeItem]:
        """
        Search for knowledge items matching the question.

        Simple keyword matching for now. Will be replaced with
        full-text search + semantic search.

        Args:
            property_id: The property UUID
            question: The search query
            limit: Max results

        Returns:
            List of matching knowledge items
        """
        # Get all answered knowledge items for this property
        result = await self.db.execute(
            select(KnowledgeItem)
            .where(KnowledgeItem.property_id == property_id)
            .where(KnowledgeItem.answer.isnot(None))
            .where(KnowledgeItem.deleted_at.is_(None))
        )
        all_items = list(result.scalars().all())

        if not all_items:
            return []

        # Simple keyword matching
        question_lower = question.lower()
        question_words = set(question_lower.split())

        # Common question patterns
        patterns = {
            'wifi': ['wifi', 'internet', 'password', 'network', 'connect'],
            'checkin': ['check-in', 'checkin', 'check in', 'arrive', 'arrival', 'key', 'door', 'code', 'access', 'enter', 'get in'],
            'checkout': ['check-out', 'checkout', 'check out', 'leave', 'leaving', 'departure'],
            'parking': ['park', 'parking', 'car', 'garage'],
            'location': ['where', 'location', 'address', 'find', 'directions'],
        }

        # Score each item
        scored_items = []
        for item in all_items:
            item_text = f"{item.question} {item.answer}".lower()
            item_words = set(item_text.split())

            # Direct word overlap
            overlap = len(question_words & item_words)
            score = overlap * 2

            # Pattern matching
            for pattern_name, keywords in patterns.items():
                if any(kw in question_lower for kw in keywords):
                    if any(kw in item_text for kw in keywords):
                        score += 5

            if score > 0:
                scored_items.append((score, item))

        # Sort by score descending
        scored_items.sort(key=lambda x: x[0], reverse=True)

        # Return top matches
        return [item for score, item in scored_items[:limit]]

    def _get_fallback_response(self, question: str) -> str:
        """Get a fallback response when no knowledge match is found."""
        question_lower = question.lower()

        # Check for common patterns
        if any(word in question_lower for word in ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening']):
            return "Hello! Welcome to your stay. How can I help you today?"

        if any(word in question_lower for word in ['thank', 'thanks', 'appreciate']):
            return "You're welcome! Let me know if you need anything else."

        if any(word in question_lower for word in ['bye', 'goodbye', 'see you']):
            return "Goodbye! Enjoy the rest of your stay. Feel free to reach out if you need anything."

        # Default fallback
        return (
            "I don't have specific information about that, but I'm happy to help! "
            "Could you provide more details about what you're looking for? "
            "If this is urgent, I can connect you with your host."
        )

    async def send_system_message(
        self,
        session_id: UUID,
        content: str
    ) -> Message:
        """
        Send a system message.

        Args:
            session_id: The guest session UUID
            content: The message content

        Returns:
            The created message
        """
        message = Message(
            guest_session_id=session_id,
            sender=MessageSender.SYSTEM,
            content=content,
        )
        self.db.add(message)
        await self.db.commit()
        await self.db.refresh(message)
        return message
