"""
Authentication API routes.

Handles:
- GET /api/auth/login - Get Hospitable OAuth URL
- GET /api/auth/callback - Handle OAuth callback
- GET /api/auth/me - Get current user
- POST /api/auth/logout - Logout
"""

from datetime import datetime, timedelta, timezone
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from core.database import get_db
from core.security import create_access_token, hash_token
from models import Host, Session
from schemas.auth import (
    HostResponse,
    LoginUrlResponse,
    MessageResponse,
    TokenResponse,
)
from schemas.base import success_response
from services.auth import AuthError, AuthService
from deps import get_current_host  # Single source of truth for auth dependency


class DevLoginRequest(BaseModel):
    """Dev-only login request."""
    email: EmailStr
    password: str

router = APIRouter()


# ==================== Dependencies ====================


async def get_auth_service(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthService:
    """Dependency to get AuthService instance."""
    return AuthService(db)


# ==================== Routes ====================


@router.get("/login")
async def get_login_url(
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> dict[str, Any]:
    """
    Get Hospitable OAuth authorization URL.

    The frontend should redirect the user to this URL to start the OAuth flow.
    """
    url, state = auth_service.get_login_url()
    return success_response(LoginUrlResponse(url=url, state=state).model_dump())


@router.get("/callback")
async def oauth_callback(
    code: str,
    state: str,
    request: Request,
    response: Response,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> RedirectResponse:
    """
    Handle Hospitable OAuth callback.

    Exchanges the authorization code for tokens, creates/updates the host,
    and redirects to the frontend with a session cookie.
    """
    try:
        # Get client info
        user_agent = request.headers.get("User-Agent")
        ip_address = request.client.host if request.client else None

        # Handle OAuth callback
        host, access_token = await auth_service.handle_oauth_callback(
            code=code,
            user_agent=user_agent,
            ip_address=ip_address,
        )

        # Create redirect response to frontend
        redirect_url = f"{settings.FRONTEND_URL}/host/oauth/callback?success=true"
        redirect_response = RedirectResponse(
            url=redirect_url,
            status_code=status.HTTP_302_FOUND,
        )

        # Set secure cookie with access token
        redirect_response.set_cookie(
            key="needs_token",
            value=access_token,
            max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            httponly=True,
            secure=settings.is_production,
            samesite="lax",
        )

        return redirect_response

    except AuthError as e:
        # Redirect to frontend with error
        error_url = f"{settings.FRONTEND_URL}/host/oauth/callback?error=auth_failed&message={str(e)}"
        return RedirectResponse(
            url=error_url,
            status_code=status.HTTP_302_FOUND,
        )


@router.post("/callback")
async def oauth_callback_json(
    code: str,
    request: Request,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> dict[str, Any]:
    """
    Handle Hospitable OAuth callback (JSON response variant).

    Use this endpoint if you want to handle the token in the frontend
    instead of using cookies.
    """
    try:
        user_agent = request.headers.get("User-Agent")
        ip_address = request.client.host if request.client else None

        host, access_token = await auth_service.handle_oauth_callback(
            code=code,
            user_agent=user_agent,
            ip_address=ip_address,
        )

        token_response = TokenResponse(
            access_token=access_token,
            token_type="Bearer",
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            host=HostResponse.model_validate(host),
        )
        return success_response(token_response.model_dump())

    except AuthError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        ) from e


@router.get("/me")
async def get_current_user(
    current_host: Annotated[Host, Depends(get_current_host)],
) -> dict[str, Any]:
    """
    Get the current authenticated host's profile.
    """
    # Convert ORM model to response schema
    return success_response(HostResponse.model_validate(current_host).model_dump())


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> dict[str, Any]:
    """
    Logout the current user.

    Revokes the session and clears the cookie.
    """
    # Get token from header or cookie
    auth_header = request.headers.get("Authorization")
    token = None

    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.removeprefix("Bearer ")
    else:
        token = request.cookies.get("needs_token")

    if token:
        await auth_service.revoke_session(token)

    # Clear cookie
    response.delete_cookie(key="needs_token")

    return success_response(MessageResponse(message="Logged out successfully").model_dump())


# ==================== Dev-Only Routes ====================


@router.post("/login/email")
async def dev_email_login(
    request_body: DevLoginRequest,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict[str, Any]:
    """
    Dev-only email/password login.

    In production, this endpoint returns 404.
    In development, it creates/finds a host by email and returns a session.

    Special handling for new@needs.ai:
    - Always resets to fresh state (deletes existing data)
    - Simulates a new customer experience for demos
    """
    if not settings.is_development:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not found",
        )

    # Check if this is the demo "new customer" account
    is_demo_new_user = request_body.email == "new@needs.ai"

    # Find existing host
    result = await db.execute(
        select(Host).where(Host.email == request_body.email)
    )
    host = result.scalar_one_or_none()

    if host and is_demo_new_user:
        # Delete all data for demo user to reset their state
        from sqlalchemy import delete
        from models.property import Property
        from models.knowledge_item import KnowledgeItem
        from models.knowledge_gap import KnowledgeGap
        from models.guest_session import GuestSession
        from models.escalation import Escalation

        # Delete related data (cascade would be ideal, but doing explicitly)
        # Get property IDs first
        props_result = await db.execute(
            select(Property.id).where(Property.host_id == host.id)
        )
        prop_ids = [row[0] for row in props_result.fetchall()]

        if prop_ids:
            # Delete knowledge items and gaps for these properties
            await db.execute(delete(KnowledgeItem).where(KnowledgeItem.property_id.in_(prop_ids)))
            await db.execute(delete(KnowledgeGap).where(KnowledgeGap.property_id.in_(prop_ids)))
            await db.execute(delete(GuestSession).where(GuestSession.property_id.in_(prop_ids)))
            await db.execute(delete(Escalation).where(Escalation.property_id.in_(prop_ids)))

            # Delete properties
            await db.execute(delete(Property).where(Property.host_id == host.id))

        # Delete sessions
        await db.execute(delete(Session).where(Session.host_id == host.id))

        # Delete the host itself
        await db.delete(host)
        await db.commit()
        host = None  # Will recreate below

    if not host:
        # Create dev host with fake hospitable_user_id
        host = Host(
            hospitable_user_id=f"dev_{request_body.email}",
            email=request_body.email,
            name=request_body.email.split("@")[0].title(),
        )
        db.add(host)
        await db.flush()

    # Create session
    expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(host.id), "type": "access"},
        expires_delta=expires_delta,
    )

    session = Session(
        host_id=host.id,
        token_hash=hash_token(access_token),
        user_agent=request.headers.get("User-Agent"),
        ip_address=request.client.host if request.client else None,
        expires_at=datetime.now(timezone.utc) + expires_delta,
    )
    db.add(session)

    # Update last login
    host.last_login_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(host)

    # Set cookie
    response.set_cookie(
        key="needs_token",
        value=access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        httponly=True,
        secure=False,  # Dev only
        samesite="lax",
    )

    return success_response({
        "host": {
            "id": str(host.id),
            "hospitable_user_id": host.hospitable_user_id,
            "email": host.email,
            "name": host.name,
            "avatar_url": host.avatar_url,
            "language": host.language,
            "timezone": host.timezone,
            "last_login_at": host.last_login_at.isoformat() if host.last_login_at else None,
            "created_at": host.created_at.isoformat() if host.created_at else None,
            "updated_at": host.updated_at.isoformat() if host.updated_at else None,
        },
        "access_token": access_token,
        "token_type": "Bearer",
    })
