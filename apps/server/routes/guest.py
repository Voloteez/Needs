"""
Guest API Endpoints.

Per 04-architecture.md API contracts.
"""

from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from deps import CurrentGuestSession, DbSession
from config import settings
from schemas.base import success_response
from schemas.guest import (
    ChatRequest,
    ChatResponse,
    CheckoutResponse,
    ContactHostRequest,
    ContactHostResponse,
    CreatePasswordRequest,
    CreatePasswordResponse,
    ExploreResponse,
    GuestLoginRequest,
    GuestLoginResponse,
    GuestPropertyResponse,
    HomeEssentialsResponse,
    MessagesResponse,
    PropertyInfoResponse,
    ReviewRequest,
    ReviewResponse,
    TripPreferencesRequest,
    TripPreferencesResponse,
    VerifyOTPRequest,
    VerifyOTPResponse,
)
from services.guest import GuestService

router = APIRouter(prefix="/guest", tags=["guest"])


# =============================================================================
# Dependencies
# =============================================================================

async def get_guest_service(db: DbSession) -> GuestService:
    """Dependency to get GuestService instance."""
    return GuestService(db)


GuestServiceDep = Annotated[GuestService, Depends(get_guest_service)]


# =============================================================================
# Public Endpoints (before authentication)
# =============================================================================

@router.get("/property/{code}")
async def get_property_by_code(
    code: str,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Get property by guest link code (before auth).

    Returns basic property info needed for the login screen.
    Generates and sends OTP if required.
    """
    result = await service.get_property_by_code(code)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.get("/guide/{code}")
async def get_guide_by_code(
    code: str,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Get digital guide by access code (public, no auth required).

    Returns the complete digital guide JSON for rendering
    the guest guide experience.
    """
    result = await service.get_digital_guide_by_code(code)
    return success_response(result)


@router.post("/verify-otp")
async def verify_otp(
    request: VerifyOTPRequest,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Verify OTP for guest authentication.

    Returns verification status and remaining attempts.
    After 3 failed attempts, the session is locked.
    """
    result = await service.verify_otp(request.code, request.otp)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.post("/create-password")
async def create_password(
    request: CreatePasswordRequest,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Set trip password after OTP verification.

    Password must be at least 6 characters.
    Requires OTP to be verified first.
    """
    result = await service.create_password(request.code, request.password)
    return success_response(CreatePasswordResponse(success=result).model_dump())


@router.post("/login")
async def login(
    request: GuestLoginRequest,
    response: Response,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Login with trip password.

    Sets HttpOnly cookie with guest session token.
    Returns session info for the frontend.
    """
    session, token, login_response = await service.login(request.code, request.password)

    # Set secure cookie with guest session token
    response.set_cookie(
        key="needs_guest_token",
        value=token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
    )

    return success_response(login_response.model_dump() if hasattr(login_response, 'model_dump') else login_response)


# =============================================================================
# Authenticated Guest Endpoints
# =============================================================================

@router.post("/preferences")
async def save_preferences(
    request: TripPreferencesRequest,
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Save trip preferences.

    Updates or creates preferences for personalized recommendations.
    """
    result = await service.save_preferences(session, request)
    return success_response(TripPreferencesResponse(saved=result).model_dump())


@router.get("/home")
async def get_home(
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Home tab data (essentials).

    Returns check-in/out info, wifi, door code, host info, etc.
    """
    result = await service.get_home_essentials(session)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.get("/property-info")
async def get_property_info(
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Property tab data.

    Returns full property details, amenities, house rules.
    """
    result = await service.get_property_info(session)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.get("/explore")
async def get_explore(
    session: CurrentGuestSession,
    service: GuestServiceDep,
    category: str | None = None,
) -> dict[str, Any]:
    """
    Explore recommendations.

    Query params:
    - category: Optional filter (restaurant, cafe, bar, grocery, pharmacy, attraction)
    """
    result = await service.get_explore_recommendations(session, category)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.post("/chat")
async def send_chat(
    request: ChatRequest,
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Send message to AI.

    Returns AI response with confidence score.
    Low confidence responses may be escalated to host.
    """
    result = await service.send_message(session, request.message)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.get("/messages")
async def get_messages(
    session: CurrentGuestSession,
    service: GuestServiceDep,
    limit: int = 50,
    before: UUID | None = None,
) -> dict[str, Any]:
    """
    Get chat history.

    Query params:
    - limit: Max messages to return (default 50)
    - before: Message ID for pagination cursor
    """
    result = await service.get_messages(session, limit, before)
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.post("/contact-host")
async def contact_host(
    request: ContactHostRequest,
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Direct message to host.

    Creates an escalation and notifies the host.
    """
    result = await service.contact_host(
        session,
        request.message,
        request.reason,
    )
    return success_response(result.model_dump() if hasattr(result, 'model_dump') else result)


@router.post("/checkout")
async def initiate_checkout(
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Initiate checkout.

    Ends the guest session.
    """
    result = await service.checkout(session)
    response = CheckoutResponse(
        checkout_confirmed=result,
        message="Thank you for staying with us!" if result else "Checkout failed",
    )
    return success_response(response.model_dump())


@router.post("/review")
async def submit_review(
    request: ReviewRequest,
    session: CurrentGuestSession,
    service: GuestServiceDep,
) -> dict[str, Any]:
    """
    Submit review.

    Rating must be 1-5. Comment is optional.
    Reviews are anonymized for GDPR compliance.
    """
    review = await service.submit_review(session, request.rating, request.comment)
    response = ReviewResponse(
        review_id=review.id,  # type: ignore[arg-type]
        message="Thank you for your review!",
    )
    return success_response(response.model_dump())
