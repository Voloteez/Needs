"""
Webhook Endpoints.

Per 04-architecture.md API contracts.
Handles incoming webhooks from Hospitable Connect API v2.
"""

import hashlib
import hmac
import logging
import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from core.database import AsyncSessionLocal
from models.billable_record import BillableRecord
from models.booking import Booking
from models.guest_session import GuestSession
from models.host import Host
from models.message import Message, MessageSender
from models.property import Property
from models.review import Review

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


async def verify_hospitable_signature(
    request: Request,
    payload: bytes,
    signature: str | None,
) -> bool:
    """
    Verify Hospitable webhook signature.

    Per 07-security.md: Always verify webhook signatures before processing.
    """
    if not signature:
        return False

    if not settings.HOSPITABLE_WEBHOOK_SECRET:
        # In development without secret, skip verification
        return settings.is_development

    expected = hmac.new(
        settings.HOSPITABLE_WEBHOOK_SECRET.encode(),
        payload,
        hashlib.sha256
    ).hexdigest()

    return hmac.compare_digest(f"sha256={expected}", signature)


def generate_access_code() -> str:
    """Generate a unique 8-character access code for guest sessions."""
    # Use uppercase letters and digits, excluding confusing chars (O, 0, I, 1, L)
    alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    return "".join(secrets.choice(alphabet) for _ in range(8))


@router.post("/hospitable")
async def handle_hospitable_webhook(
    request: Request,
    x_hospitable_signature: str | None = Header(None, alias="X-Hospitable-Signature"),
) -> dict:
    """
    Receive Hospitable Connect v2 webhooks.

    Webhook Events:
    - reservation.created: New booking
    - reservation.changed: Dates/status changed
    - property.created: New property connected
    - property.changed: Property updated
    - message.created: Guest or host sends message
    - review.created: New review received

    Security:
    - Verify X-Hospitable-Signature header
    - Webhook IP Whitelist: 38.80.170.0/24
    """
    payload = await request.body()

    # Verify signature
    if not await verify_hospitable_signature(request, payload, x_hospitable_signature):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    # Parse payload
    try:
        data = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    action = data.get("action", "")
    logger.info(f"Received webhook: {action}")

    # Route to appropriate handler
    try:
        if action == "reservation.created":
            await handle_reservation_created(data)
        elif action == "reservation.changed":
            await handle_reservation_changed(data)
        elif action == "property.created":
            await handle_property_created(data)
        elif action == "property.changed":
            await handle_property_changed(data)
        elif action == "message.created":
            await handle_message_created(data)
        elif action == "review.created":
            await handle_review_created(data)
        else:
            # Unknown action - log but don't fail
            logger.warning(f"Unknown webhook action: {action}")
    except Exception as e:
        logger.error(f"Webhook handler error for {action}: {e}")
        # Still return 200 to prevent retries for our errors
        # Hospitable will retry on non-200

    return {"received": True}


# =============================================================================
# Webhook Handlers
# =============================================================================


async def handle_reservation_created(data: dict[str, Any]) -> None:
    """
    Handle new booking webhook.

    Actions:
    1. Find property by hospitable_property_id
    2. Create booking record
    3. Create guest_session with access code
    4. Create billable_record if property is activated
    """
    reservation = data.get("data", {})
    attributes = reservation.get("attributes", {})
    relationships = reservation.get("relationships", {})
    included = data.get("included", [])

    # Extract data from payload
    hospitable_booking_id = reservation.get("id")
    hospitable_property_id = relationships.get("property", {}).get("data", {}).get("id")

    if not hospitable_booking_id or not hospitable_property_id:
        logger.error("Missing required IDs in reservation.created webhook")
        return

    # Extract guest info from included
    guest_data = {}
    for item in included:
        if item.get("type") == "guest":
            guest_data = item.get("attributes", {})
            break

    guest_first = guest_data.get("first_name", "")
    guest_last = guest_data.get("last_name", "")
    guest_name = f"{guest_first} {guest_last}".strip() or "Guest"

    # Parse dates
    arrival_str = attributes.get("arrival_date")
    departure_str = attributes.get("departure_date")

    if not arrival_str or not departure_str:
        logger.error("Missing dates in reservation.created webhook")
        return

    try:
        check_in = date.fromisoformat(arrival_str)
        check_out = date.fromisoformat(departure_str)
    except ValueError as e:
        logger.error(f"Invalid date format: {e}")
        return

    async with AsyncSessionLocal() as db:
        # Find property by hospitable_property_id
        result = await db.execute(
            select(Property).where(Property.hospitable_property_id == hospitable_property_id)
        )
        property_obj = result.scalar_one_or_none()

        if not property_obj:
            logger.warning(f"Property not found for hospitable_id: {hospitable_property_id}")
            return

        # Check if booking already exists
        existing = await db.execute(
            select(Booking).where(Booking.hospitable_booking_id == hospitable_booking_id)
        )
        if existing.scalar_one_or_none():
            logger.info(f"Booking already exists: {hospitable_booking_id}")
            return

        # Create booking
        booking = Booking(
            property_id=property_obj.id,
            hospitable_booking_id=hospitable_booking_id,
            guest_name=guest_name,
            guest_email=guest_data.get("email"),
            guest_phone=guest_data.get("phone"),
            guest_count=attributes.get("guest_count", 1),
            source_platform=attributes.get("platform"),
            check_in_date=check_in,
            check_out_date=check_out,
            status=attributes.get("status", "confirmed"),
        )
        db.add(booking)
        await db.flush()  # Get booking.id

        # Create guest session
        access_code = generate_access_code()
        # Ensure unique access code
        for _ in range(10):
            existing_code = await db.execute(
                select(GuestSession).where(GuestSession.access_code == access_code)
            )
            if not existing_code.scalar_one_or_none():
                break
            access_code = generate_access_code()

        # Session expires 24 hours after checkout
        expires_at = datetime.combine(
            check_out,
            datetime.max.time(),
            tzinfo=timezone.utc
        ) + timedelta(hours=24)

        guest_session = GuestSession(
            property_id=property_obj.id,
            booking_id=booking.id,
            access_code=access_code,
            status="active",
            expires_at=expires_at,
        )
        db.add(guest_session)

        # Create billable record if property is activated and selected
        if property_obj.is_selected and property_obj.status == "activated":
            now = datetime.now(timezone.utc)

            # Check if billable record already exists for this month
            existing_billable = await db.execute(
                select(BillableRecord).where(
                    BillableRecord.property_id == property_obj.id,
                    BillableRecord.billing_year == now.year,
                    BillableRecord.billing_month == now.month,
                )
            )
            if not existing_billable.scalar_one_or_none():
                billable = BillableRecord(
                    property_id=property_obj.id,
                    host_id=property_obj.host_id,
                    billing_year=now.year,
                    billing_month=now.month,
                    triggered_by_booking_id=booking.id,
                    property_name=property_obj.name,
                )
                db.add(billable)

        await db.commit()
        logger.info(f"Created booking {booking.id} with session {guest_session.access_code}")


async def handle_reservation_changed(data: dict[str, Any]) -> None:
    """
    Handle booking change webhook.

    Actions:
    1. Find booking by hospitable_booking_id
    2. Update dates, status, guest count as needed
    """
    reservation = data.get("data", {})
    attributes = reservation.get("attributes", {})

    hospitable_booking_id = reservation.get("id")
    if not hospitable_booking_id:
        logger.error("Missing booking ID in reservation.changed webhook")
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Booking).where(Booking.hospitable_booking_id == hospitable_booking_id)
        )
        booking = result.scalar_one_or_none()

        if not booking:
            logger.warning(f"Booking not found for update: {hospitable_booking_id}")
            return

        # Update fields if provided
        if "arrival_date" in attributes:
            try:
                booking.check_in_date = date.fromisoformat(attributes["arrival_date"])
            except ValueError:
                pass

        if "departure_date" in attributes:
            try:
                booking.check_out_date = date.fromisoformat(attributes["departure_date"])
            except ValueError:
                pass

        if "status" in attributes:
            new_status = attributes["status"]
            booking.status = new_status

            # Handle cancellation
            if new_status == "cancelled" and not booking.cancelled_at:
                booking.cancelled_at = datetime.now(timezone.utc)

        if "guest_count" in attributes:
            booking.guest_count = attributes["guest_count"]

        await db.commit()
        logger.info(f"Updated booking: {hospitable_booking_id}")


async def handle_property_created(data: dict[str, Any]) -> None:
    """
    Handle new property connected webhook.

    Actions:
    1. Find host by looking up existing properties with same pattern
    2. Create property record with details from webhook

    Note: This is typically handled during OAuth sync, but webhook
    ensures we catch properties added after initial sync.
    """
    property_data = data.get("data", {})
    attributes = property_data.get("attributes", {})

    hospitable_property_id = property_data.get("id")
    if not hospitable_property_id:
        logger.error("Missing property ID in property.created webhook")
        return

    async with AsyncSessionLocal() as db:
        # Check if property already exists
        existing = await db.execute(
            select(Property).where(Property.hospitable_property_id == hospitable_property_id)
        )
        if existing.scalar_one_or_none():
            logger.info(f"Property already exists: {hospitable_property_id}")
            return

        # We need a host_id but webhook doesn't provide it directly
        # In production, webhooks are registered per-host, so we'd know the host
        # For now, log and skip - the sync job will pick it up
        logger.warning(f"Property created webhook received but no host context: {hospitable_property_id}")


async def handle_property_changed(data: dict[str, Any]) -> None:
    """
    Handle property updated webhook.

    Actions:
    1. Find property by hospitable_property_id
    2. Update name, address, coordinates, etc.
    """
    property_data = data.get("data", {})
    attributes = property_data.get("attributes", {})

    hospitable_property_id = property_data.get("id")
    if not hospitable_property_id:
        logger.error("Missing property ID in property.changed webhook")
        return

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Property).where(Property.hospitable_property_id == hospitable_property_id)
        )
        property_obj = result.scalar_one_or_none()

        if not property_obj:
            logger.warning(f"Property not found for update: {hospitable_property_id}")
            return

        # Update basic info
        if "name" in attributes:
            property_obj.name = attributes["name"]

        if "timezone" in attributes:
            # Store timezone somewhere if needed
            pass

        # Update address
        address = attributes.get("address", {})
        if address:
            if "street" in address:
                property_obj.address_street = address["street"]
            if "city" in address:
                property_obj.address_city = address["city"]
            if "state" in address:
                property_obj.address_state = address["state"]
            if "country" in address:
                property_obj.address_country = address["country"]
            if "postal_code" in address:
                property_obj.address_postal_code = address["postal_code"]

        # Update coordinates
        coordinates = attributes.get("coordinates", {})
        if coordinates:
            if "latitude" in coordinates:
                property_obj.latitude = coordinates["latitude"]
            if "longitude" in coordinates:
                property_obj.longitude = coordinates["longitude"]

        property_obj.last_synced_at = datetime.now(timezone.utc)
        await db.commit()
        logger.info(f"Updated property: {hospitable_property_id}")


async def handle_message_created(data: dict[str, Any]) -> None:
    """
    Handle message webhook.

    Actions:
    1. Find guest_session by reservation (via booking)
    2. Store message
    3. If from guest, could trigger AI response (for future implementation)

    Note: Messages through Hospitable are from the OTA (Airbnb/Vrbo).
    Our Nexus app messages are stored directly, not via webhook.
    """
    message_data = data.get("data", {})
    attributes = message_data.get("attributes", {})
    relationships = message_data.get("relationships", {})

    hospitable_message_id = message_data.get("id")
    hospitable_reservation_id = relationships.get("reservation", {}).get("data", {}).get("id")

    if not hospitable_reservation_id:
        logger.error("Missing reservation ID in message.created webhook")
        return

    message_body = attributes.get("body", "")
    sender_type = attributes.get("sender", "guest")  # "guest" or "host"
    sent_at_str = attributes.get("sent_at")

    async with AsyncSessionLocal() as db:
        # Find booking by hospitable_booking_id
        result = await db.execute(
            select(Booking).where(Booking.hospitable_booking_id == hospitable_reservation_id)
        )
        booking = result.scalar_one_or_none()

        if not booking:
            logger.warning(f"Booking not found for message: {hospitable_reservation_id}")
            return

        # Get the guest session for this booking
        session_result = await db.execute(
            select(GuestSession).where(GuestSession.booking_id == booking.id)
        )
        guest_session = session_result.scalar_one_or_none()

        if not guest_session:
            logger.warning(f"Guest session not found for booking: {booking.id}")
            return

        # Map sender type
        if sender_type == "guest":
            message_sender = MessageSender.GUEST
        elif sender_type == "host":
            message_sender = MessageSender.HOST
        else:
            message_sender = MessageSender.SYSTEM

        # Create message record
        # Note: We store OTA messages for history, marked with rich_content metadata
        message = Message(
            guest_session_id=guest_session.id,
            sender=message_sender,
            content=message_body,
            rich_content={
                "source": "hospitable_webhook",
                "hospitable_message_id": hospitable_message_id,
                "platform": booking.source_platform,
            },
        )
        db.add(message)
        await db.commit()

        logger.info(f"Stored message from {sender_type} for session {guest_session.id}")

        # Future: If message is from guest and we want AI to respond
        # via OTA, we could trigger that here


async def handle_review_created(data: dict[str, Any]) -> None:
    """
    Handle new review webhook.

    Actions:
    1. Find property by hospitable data
    2. Store review (anonymized per GDPR)
    3. Notify host (future: WebSocket/email)
    """
    review_data = data.get("data", {})
    attributes = review_data.get("attributes", {})
    relationships = review_data.get("relationships", {})

    hospitable_property_id = relationships.get("property", {}).get("data", {}).get("id")
    if not hospitable_property_id:
        # Try to get from reservation
        hospitable_reservation_id = relationships.get("reservation", {}).get("data", {}).get("id")
        if hospitable_reservation_id:
            # Look up property via booking
            async with AsyncSessionLocal() as db:
                result = await db.execute(
                    select(Booking).where(Booking.hospitable_booking_id == hospitable_reservation_id)
                )
                booking = result.scalar_one_or_none()
                if booking:
                    hospitable_property_id = str(booking.property_id)

    if not hospitable_property_id:
        logger.error("Could not determine property for review webhook")
        return

    # Extract review data
    rating = attributes.get("rating", 5)
    comment = attributes.get("comment") or attributes.get("text")

    # For anonymization, we use current month/year
    # In production, we might get the stay date from the reservation
    now = datetime.now(timezone.utc)

    async with AsyncSessionLocal() as db:
        # Find property
        result = await db.execute(
            select(Property).where(Property.hospitable_property_id == hospitable_property_id)
        )
        property_obj = result.scalar_one_or_none()

        if not property_obj:
            logger.warning(f"Property not found for review: {hospitable_property_id}")
            return

        # Create anonymized review
        review = Review(
            property_id=property_obj.id,
            stay_month=now.month,
            stay_year=now.year,
            rating=rating,
            comment=comment,
        )
        db.add(review)
        await db.commit()

        logger.info(f"Stored review for property {property_obj.id}: {rating} stars")

        # Future: Notify host via WebSocket or email
        # await notify_host_new_review(property_obj.host_id, review)
