"""
Guest service - business logic for guest endpoints.

Per 04-architecture.md and 07-security.md specifications.
"""

import logging
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from config import settings
from core.exceptions import AuthenticationError, NotFoundError, ValidationError
from core.security import (
    create_jwt_token,
    generate_otp,
    hash_password,
    verify_password,
)
from models import (
    Booking,
    Escalation,
    EscalationReason,
    GuestSession,
    KnowledgeItem,
    Message,
    MessageSender,
    Property,
    Recommendation,
    Review,
    TripPreference,
)

from schemas.guest import (
    ChatResponse,
    ContactHostResponse,
    EssentialItem,
    ExploreResponse,
    HomeEssentialsResponse,
    GuestLoginResponse,
    GuestPropertyResponse,
    MessageItem,
    MessagesResponse,
    PropertyInfoResponse,
    RecommendationItem,
    TripPreferencesRequest,
    VerifyOTPResponse,
)

logger = logging.getLogger(__name__)


class GuestService:
    """
    Service for handling guest operations.

    All operations are scoped to the guest's session for tenant isolation.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    # =========================================================================
    # Property & Session Management (Unauthenticated)
    # =========================================================================

    async def get_property_by_code(self, code: str) -> GuestPropertyResponse:
        """
        Look up property by guest access code.

        Creates or retrieves existing GuestSession.
        Generates OTP if session requires verification.

        Args:
            code: Guest link code

        Returns:
            Property info with session details

        Raises:
            NotFoundError: If code is invalid or booking not found
        """
        # Find guest session by access code
        result = await self.db.execute(
            select(GuestSession)
            .options(
                selectinload(GuestSession.booking),
                selectinload(GuestSession.parent_property).selectinload(Property.host),
            )
            .where(GuestSession.access_code == code)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise NotFoundError("Invalid access code")

        booking = session.booking
        prop = session.parent_property

        if not booking or not prop:
            raise NotFoundError("Booking or property not found")

        # Check if OTP is required (not yet verified and no password set)
        has_password = session.password_hash is not None
        requires_verification = (
            session.otp_verified_at is None
            and not has_password
        )

        # Generate OTP if needed and not locked
        if requires_verification and session.otp_locked_at is None:
            otp = generate_otp(6)
            session.otp_hash = hash_password(otp)
            session.otp_attempts = 0
            await self.db.commit()
            # In production, send OTP via SMS/email
            # For dev, log it
            print(f"[DEV] OTP for {code}: {otp}")

        # Get host name from property relationship
        host_name = None
        if prop.host:
            host_name = prop.host.name

        return GuestPropertyResponse(
            property_name=prop.display_name or prop.name,
            photo_url=prop.photo_url,
            host_name=host_name,
            guest_name=booking.guest_name,
            check_in_date=str(booking.check_in_date) if booking.check_in_date else None,
            check_out_date=str(booking.check_out_date) if booking.check_out_date else None,
            has_password=has_password,
            requires_verification=requires_verification,
        )

    async def get_digital_guide_by_code(self, code: str) -> dict:
        """
        Get digital guide by guest access code.

        Returns the complete digital guide JSON for the guest experience.
        This is a public endpoint (no auth required) — guests access guides
        directly via their access code.

        Args:
            code: Guest access code (guest_link_code on property)

        Returns:
            Digital guide JSON

        Raises:
            NotFoundError: If code is invalid or guide not found
        """
        # Look up property by guest_link_code
        result = await self.db.execute(
            select(Property).where(
                Property.guest_link_code == code,
                Property.deleted_at.is_(None),
            )
        )
        prop = result.scalar_one_or_none()

        if not prop:
            raise NotFoundError("Guide not found for this access code")

        if not prop.digital_guide:
            raise NotFoundError("No digital guide configured for this property")

        return prop.digital_guide

    async def verify_otp(self, code: str, otp: str) -> VerifyOTPResponse:
        """
        Verify OTP for guest authentication.

        Args:
            code: Guest access code
            otp: 6-digit OTP

        Returns:
            Verification result with attempts remaining

        Raises:
            NotFoundError: If session not found
            AuthenticationError: If session is locked
        """
        # Find session
        result = await self.db.execute(
            select(GuestSession).where(GuestSession.access_code == code)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise NotFoundError("Invalid access code")

        # Check if locked
        if session.otp_locked_at is not None:
            raise AuthenticationError("Too many attempts. Please contact host.")

        # Check attempts
        if session.otp_attempts >= 3:
            session.otp_locked_at = datetime.now(timezone.utc)
            await self.db.commit()
            raise AuthenticationError("Too many attempts. Please contact host.")

        # Verify OTP
        if not session.otp_hash:
            raise ValidationError("OTP not generated. Please refresh the page.")

        if verify_password(otp, session.otp_hash):
            # Success
            session.otp_verified_at = datetime.now(timezone.utc)
            await self.db.commit()
            return VerifyOTPResponse(
                verified=True,
                has_password=session.password_hash is not None,
            )
        else:
            # Failure
            session.otp_attempts += 1

            if session.otp_attempts >= 3:
                session.otp_locked_at = datetime.now(timezone.utc)

            await self.db.commit()
            return VerifyOTPResponse(
                verified=False,
                has_password=False,
            )

    async def create_password(self, code: str, password: str) -> bool:
        """
        Create trip password after OTP verification.

        Args:
            code: Guest access code
            password: New trip password (min 6 chars)

        Returns:
            True if successful

        Raises:
            NotFoundError: If session not found
            AuthenticationError: If OTP not verified
            ValidationError: If password too short
        """
        if len(password) < 6:
            raise ValidationError("Password must be at least 6 characters")

        # Find session
        result = await self.db.execute(
            select(GuestSession).where(GuestSession.access_code == code)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise NotFoundError("Invalid access code")

        # Verify OTP was verified
        if session.otp_verified_at is None:
            raise AuthenticationError("OTP verification required first")

        # Hash and store password
        session.password_hash = hash_password(password)
        await self.db.commit()

        return True

    async def login(self, code: str, password: str) -> tuple[GuestSession, str, GuestLoginResponse]:
        """
        Login with trip password.

        Args:
            code: Guest access code
            password: Trip password

        Returns:
            Tuple of (session, jwt_token, response_data)

        Raises:
            NotFoundError: If session not found
            AuthenticationError: If password invalid or session inactive
        """
        # Find session with booking and property
        result = await self.db.execute(
            select(GuestSession)
            .options(
                selectinload(GuestSession.booking),
                selectinload(GuestSession.parent_property),
            )
            .where(GuestSession.access_code == code)
        )
        session = result.scalar_one_or_none()

        if not session:
            raise NotFoundError("Invalid access code")

        # Check session is active
        if session.status != "active":
            raise AuthenticationError("Session is not active")

        # Verify password
        if not session.password_hash:
            raise AuthenticationError("Password not set. Please complete setup first.")

        if not verify_password(password, session.password_hash):
            raise AuthenticationError("Invalid password")

        # Create JWT token for guest session
        token = create_jwt_token(
            data={"sub": str(session.id)},
            token_type="guest",
        )

        booking = session.booking
        prop = session.parent_property

        response = GuestLoginResponse(
            guest_name=booking.guest_name if booking else "Guest",
            property_name=prop.display_name or prop.name if prop else "Property",
            check_in=datetime.combine(booking.check_in_date, datetime.min.time()) if booking else datetime.now(timezone.utc),
            check_out=datetime.combine(booking.check_out_date, datetime.min.time()) if booking else datetime.now(timezone.utc),
        )

        return session, token, response

    # =========================================================================
    # Guest Data (Authenticated)
    # =========================================================================

    async def save_preferences(
        self,
        session: GuestSession,
        prefs: TripPreferencesRequest,
    ) -> bool:
        """
        Save or update trip preferences.

        Args:
            session: Current guest session
            prefs: Preference data

        Returns:
            True if successful
        """
        # Check if preference exists
        result = await self.db.execute(
            select(TripPreference).where(
                TripPreference.guest_session_id == session.id
            )
        )
        trip_pref = result.scalar_one_or_none()

        if trip_pref:
            # Update existing
            trip_pref.trip_type = prefs.trip_type
            trip_pref.interests = prefs.interests
            trip_pref.budget = prefs.budget
        else:
            # Create new
            trip_pref = TripPreference(
                guest_session_id=session.id,
                trip_type=prefs.trip_type,
                interests=prefs.interests,
                budget=prefs.budget,
            )
            self.db.add(trip_pref)

        await self.db.commit()
        return True

    async def get_home_essentials(self, session: GuestSession) -> HomeEssentialsResponse:
        """
        Get home tab essentials data.

        Args:
            session: Current guest session

        Returns:
            Home essentials including wifi, door code, etc.
        """
        # Load related data
        result = await self.db.execute(
            select(GuestSession)
            .options(
                selectinload(GuestSession.booking),
                selectinload(GuestSession.parent_property).selectinload(Property.host),
            )
            .where(GuestSession.id == session.id)
        )
        session = result.scalar_one()

        booking = session.booking
        prop = session.parent_property
        host = prop.host if prop else None

        # Extract wifi and door code from knowledge items
        wifi_name = None
        wifi_password = None
        door_code = None

        if prop:
            # Search knowledge items for critical info
            knowledge_result = await self.db.execute(
                select(KnowledgeItem)
                .where(
                    KnowledgeItem.property_id == prop.id,
                    KnowledgeItem.category == "critical",
                    KnowledgeItem.answer.isnot(None),
                    KnowledgeItem.deleted_at.is_(None),
                )
            )
            knowledge_items = knowledge_result.scalars().all()

            for item in knowledge_items:
                q_lower = item.question.lower()
                a = item.answer or ""

                # Extract wifi info
                if "wifi" in q_lower and "name" in q_lower:
                    wifi_name = a
                elif "wifi" in q_lower and ("password" in q_lower or "code" in q_lower):
                    wifi_password = a
                elif "wifi" in q_lower and wifi_password is None:
                    # Generic wifi question might contain both
                    wifi_password = a

                # Extract door/access code
                if ("door" in q_lower or "access" in q_lower or "entry" in q_lower) and "code" in q_lower:
                    door_code = a
                elif "key" in q_lower and "code" in q_lower:
                    door_code = a

        # Build essentials list from critical knowledge items
        essentials = []
        if prop:
            for item in knowledge_items:
                if item.answer:
                    essentials.append(EssentialItem(
                        question=item.question,
                        answer=item.answer,
                    ))

        return HomeEssentialsResponse(
            property_name=prop.display_name or prop.name if prop else "Property",
            check_in=str(booking.check_in_date) if booking and booking.check_in_date else "",
            check_out=str(booking.check_out_date) if booking and booking.check_out_date else "",
            check_in_time=prop.check_in_time.strftime("%H:%M") if prop and prop.check_in_time else None,
            check_out_time=prop.check_out_time.strftime("%H:%M") if prop and prop.check_out_time else None,
            wifi_name=wifi_name,
            wifi_password=wifi_password,
            door_code=door_code,
            host_name=host.name if host else "Host",
            host_photo=host.avatar_url if host else None,
            essentials=essentials,
        )

    async def get_property_info(self, session: GuestSession) -> PropertyInfoResponse:
        """
        Get full property information.

        Args:
            session: Current guest session

        Returns:
            Complete property details
        """
        # Load property
        result = await self.db.execute(
            select(Property).where(Property.id == session.property_id)
        )
        prop = result.scalar_one_or_none()

        if not prop:
            raise NotFoundError("Property not found")

        # Build address string
        address_parts = []
        if prop.address_street:
            address_parts.append(prop.address_street)
        if prop.address_city:
            address_parts.append(prop.address_city)
        if prop.address_state:
            address_parts.append(prop.address_state)
        if prop.address_postal_code:
            address_parts.append(prop.address_postal_code)
        address_parts.append(prop.address_country)
        address = ", ".join(address_parts)

        return PropertyInfoResponse(
            name=prop.name,
            display_name=prop.display_name,
            description=prop.description,
            address=address,
            latitude=float(prop.latitude) if prop.latitude else None,
            longitude=float(prop.longitude) if prop.longitude else None,
            photos=prop.photos or [],
            amenities=prop.amenities or [],
            house_rules=prop.house_rules,
            bedrooms=prop.bedrooms,
            bathrooms=float(prop.bathrooms) if prop.bathrooms else None,
            max_guests=prop.max_guests,
        )

    async def get_explore_recommendations(
        self,
        session: GuestSession,
        category: str | None = None,
    ) -> ExploreResponse:
        """
        Get explore recommendations for property.

        Args:
            session: Current guest session
            category: Optional category filter

        Returns:
            List of recommendations
        """
        # Build query
        query = select(Recommendation).where(
            Recommendation.property_id == session.property_id,
            Recommendation.deleted_at.is_(None),
        )

        if category:
            query = query.where(Recommendation.category == category)

        query = query.order_by(
            Recommendation.is_featured.desc(),
            Recommendation.display_order,
            Recommendation.name,
        )

        result = await self.db.execute(query)
        recommendations = result.scalars().all()

        items = [
            RecommendationItem(
                id=rec.id,  # type: ignore[arg-type]
                name=rec.name,
                category=rec.category,
                description=rec.description,
                address=rec.address,
                latitude=float(rec.latitude) if rec.latitude else None,
                longitude=float(rec.longitude) if rec.longitude else None,
                price_level=rec.price_level,
                photo_url=rec.photo_url,
                host_notes=rec.host_notes,
                is_featured=rec.is_featured,
            )
            for rec in recommendations
        ]

        return ExploreResponse(recommendations=items)

    # =========================================================================
    # Chat & Messages
    # =========================================================================

    async def send_message(self, session: GuestSession, message: str) -> ChatResponse:
        """
        Send a chat message and get AI response.

        Args:
            session: Current guest session
            message: User message

        Returns:
            AI response with confidence
        """
        # Save guest message
        guest_msg = Message(
            guest_session_id=session.id,
            sender=MessageSender.GUEST,
            content=message,
        )
        self.db.add(guest_msg)
        await self.db.flush()

        # Get property info for context
        result = await self.db.execute(
            select(Property).where(Property.id == session.property_id)
        )
        prop = result.scalar_one_or_none()

        # Get relevant knowledge items using two-tier search
        from services.knowledge import KnowledgeService
        knowledge_svc = KnowledgeService(self.db)
        knowledge_items = await knowledge_svc.search_knowledge(
            property_id=session.property_id,
            query=message,
            limit=10,
        )

        # Build context and property info for Gemini
        context = [
            {"question": ki.question, "answer": ki.answer}
            for ki in knowledge_items
            if ki.answer
        ]

        property_info = {
            "name": prop.display_name or prop.name if prop else "the property",
            "city": prop.address_city if prop else "",
            "country": prop.address_country if prop else "",
        }

        # Generate AI response
        ai_response = "I'm here to help! However, I don't have specific information to answer that question."
        confidence = 0
        escalated = False
        sources = []

        try:
            # Import Gemini client
            from integrations.gemini.client import GeminiClient, GeminiError

            if settings.GEMINI_API_KEY:
                gemini = GeminiClient()

                # First classify the message
                classification = await gemini.classify_message(message)
                category = classification.get("category", "other")

                # Auto-escalate emergency or host_request messages
                if category in ["emergency", "host_request"]:
                    escalated = True
                    reason = (
                        EscalationReason.EMERGENCY.value
                        if category == "emergency"
                        else EscalationReason.GUEST_REQUESTED.value
                    )
                    escalation = Escalation(
                        property_id=session.property_id,
                        guest_session_id=session.id,
                        trigger_message_id=guest_msg.id,
                        reason=reason,
                    )
                    self.db.add(escalation)
                    if category == "emergency":
                        ai_response = "I'm immediately notifying the host about your urgent situation. They will contact you as soon as possible. If this is a life-threatening emergency, please also call local emergency services."
                        confidence = 100
                    else:
                        ai_response = "I've notified the host about your request to speak with them directly. They'll get back to you shortly."
                        confidence = 100
                else:
                    # Generate response using knowledge base
                    result_data = await gemini.generate_response(
                        question=message,
                        context=context,
                        property_info=property_info,
                    )
                    ai_response = result_data.get("response", ai_response)
                    confidence = result_data.get("confidence", 0)

                    # Add sources (knowledge items used)
                    sources = [ki.question for ki in knowledge_items[:3] if ki.answer]

                    # Update usage tracking for knowledge items
                    if knowledge_items:
                        item_ids = [ki.id for ki in knowledge_items]
                        await self.db.execute(
                            update(KnowledgeItem)
                            .where(KnowledgeItem.id.in_(item_ids))
                            .values(
                                times_used=KnowledgeItem.times_used + 1,
                                last_used_at=datetime.now(timezone.utc),
                            )
                        )

                    # Low confidence triggers escalation
                    if confidence < 50:
                        escalated = True
                        escalation = Escalation(
                            property_id=session.property_id,
                            guest_session_id=session.id,
                            trigger_message_id=guest_msg.id,
                            reason=EscalationReason.LOW_CONFIDENCE.value,
                        )
                        self.db.add(escalation)
                        ai_response += "\n\nI've also notified the host to help with your question."

        except Exception as e:
            logger.error(f"AI response error: {e}")
            ai_response = "I'm having trouble processing that right now. Let me connect you with the host."
            confidence = 0
            escalated = True
            escalation = Escalation(
                property_id=session.property_id,
                guest_session_id=session.id,
                trigger_message_id=guest_msg.id,
                reason=EscalationReason.UNKNOWN_QUESTION.value,
            )
            self.db.add(escalation)

        # Save AI message
        ai_msg = Message(
            guest_session_id=session.id,
            sender=MessageSender.AI,
            content=ai_response,
            confidence=confidence,
        )
        self.db.add(ai_msg)
        await self.db.commit()

        # Send WebSocket notification to host if escalated
        if escalated:
            try:
                from jobs.websocket import notify_host_escalation

                if prop and prop.host_id:
                    booking = await self.db.execute(
                        select(Booking).where(Booking.id == session.booking_id)
                    )
                    booking_data = booking.scalar_one_or_none()
                    guest_name = booking_data.guest_name if booking_data else "Guest"

                    await notify_host_escalation(
                        host_id=prop.host_id,  # type: ignore[arg-type]
                        escalation_id=escalation.id,
                        session_id=session.id,
                        guest_name=guest_name,
                        property_name=prop.display_name or prop.name,
                        reason="low_confidence" if confidence < 50 else "guest_request",
                        trigger_message=message[:200],
                    )
            except Exception as e:
                logger.warning(f"Failed to send WebSocket notification: {e}")

        return ChatResponse(
            response=ai_response,
            confidence=confidence,
            message_id=ai_msg.id,
            escalated=escalated,
        )

    async def get_messages(
        self,
        session: GuestSession,
        limit: int = 50,
        before: UUID | None = None,
    ) -> MessagesResponse:
        """
        Get chat message history.

        Args:
            session: Current guest session
            limit: Max messages to return
            before: Cursor for pagination (message ID)

        Returns:
            List of messages
        """
        query = select(Message).where(
            Message.guest_session_id == session.id
        ).order_by(Message.created_at.desc()).limit(limit + 1)

        if before:
            # Get the message to use as cursor
            cursor_result = await self.db.execute(
                select(Message).where(Message.id == before)
            )
            cursor_msg = cursor_result.scalar_one_or_none()
            if cursor_msg:
                query = query.where(Message.created_at < cursor_msg.created_at)

        result = await self.db.execute(query)
        messages = result.scalars().all()

        # Check if there are more
        has_more = len(messages) > limit
        if has_more:
            messages = messages[:limit]

        # Map sender to role per spec (guest, ai, host)
        sender_to_role = {
            MessageSender.GUEST: "guest",
            MessageSender.AI: "ai",
            MessageSender.HOST: "host",
            MessageSender.SYSTEM: "host",  # System messages shown as host
        }

        items = [
            MessageItem(
                id=msg.id,
                role=sender_to_role.get(msg.sender, "ai"),
                content=msg.content,
                created_at=msg.created_at,
            )
            for msg in reversed(messages)  # Return in chronological order
        ]

        return MessagesResponse(messages=items, has_more=has_more)

    # =========================================================================
    # Escalation & Lifecycle
    # =========================================================================

    async def contact_host(
        self,
        session: GuestSession,
        message: str,
        reason: str = "general",
    ) -> ContactHostResponse:
        """
        Contact host directly (escalation).

        Args:
            session: Current guest session
            message: Message content
            reason: Reason for contact (general, urgent, complaint)

        Returns:
            Escalation details
        """
        # Map reason string to enum
        reason_map = {
            "general": EscalationReason.GUEST_REQUESTED.value,
            "urgent": EscalationReason.EMERGENCY.value,
            "complaint": EscalationReason.COMPLAINT.value,
        }
        escalation_reason = reason_map.get(reason, EscalationReason.GUEST_REQUESTED.value)

        # Create system message in chat
        system_msg = Message(
            guest_session_id=session.id,
            sender=MessageSender.SYSTEM,
            content=f"[Contact Host] {message}",
        )
        self.db.add(system_msg)
        await self.db.flush()

        # Create escalation
        escalation = Escalation(
            property_id=session.property_id,
            guest_session_id=session.id,
            trigger_message_id=system_msg.id,
            reason=escalation_reason,
        )
        self.db.add(escalation)
        await self.db.commit()

        # Send WebSocket notification to host
        try:
            from jobs.websocket import notify_host_escalation

            # Get property and booking info
            prop_result = await self.db.execute(
                select(Property).where(Property.id == session.property_id)
            )
            prop = prop_result.scalar_one_or_none()

            booking_result = await self.db.execute(
                select(Booking).where(Booking.id == session.booking_id)
            )
            booking = booking_result.scalar_one_or_none()

            if prop and prop.host_id:
                await notify_host_escalation(
                    host_id=prop.host_id,  # type: ignore[arg-type]
                    escalation_id=escalation.id,
                    session_id=session.id,
                    guest_name=booking.guest_name if booking else "Guest",
                    property_name=prop.display_name or prop.name,
                    reason=reason,
                    trigger_message=message[:200],
                )
        except Exception as e:
            logger.warning(f"Failed to send WebSocket notification: {e}")

        return ContactHostResponse(
            escalation_id=escalation.id,
            message="Your message has been sent to the host",
        )

    async def checkout(self, session: GuestSession) -> bool:
        """
        Initiate checkout - end guest session.

        Args:
            session: Current guest session

        Returns:
            True if successful
        """
        session.status = "ended"
        session.ended_at = datetime.now(timezone.utc)
        await self.db.commit()
        return True

    async def submit_review(
        self,
        session: GuestSession,
        rating: int,
        comment: str | None = None,
    ) -> Review:
        """
        Submit a review for the stay.

        Args:
            session: Current guest session
            rating: Rating 1-5
            comment: Optional comment

        Returns:
            Created review

        Raises:
            ValidationError: If rating invalid
        """
        if not 1 <= rating <= 5:
            raise ValidationError("Rating must be between 1 and 5")

        # Get booking for stay date info
        result = await self.db.execute(
            select(Booking).where(Booking.id == session.booking_id)
        )
        booking = result.scalar_one_or_none()

        # Use check-out date for anonymized time reference
        stay_date = booking.check_out_date if booking else datetime.now(timezone.utc).date()

        review = Review(
            property_id=session.property_id,
            stay_month=stay_date.month,
            stay_year=stay_date.year,
            rating=rating,
            comment=comment,
        )
        self.db.add(review)
        await self.db.commit()

        return review
