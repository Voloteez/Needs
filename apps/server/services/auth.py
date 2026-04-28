"""
Authentication service - handles OAuth flow and session management.
"""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from core.security import (
    create_access_token,
    decrypt_token,
    encrypt_token,
    generate_state_token,
    hash_token,
)
from integrations.hospitable import hospitable_client, HospitableAPIError
from models import Host, HospitableToken, Session


class AuthError(Exception):
    """Authentication error."""
    pass


class AuthService:
    """
    Service for handling authentication operations.

    This service manages:
    - OAuth flow with Hospitable
    - Host creation/retrieval
    - Session management
    - Token storage and retrieval
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    # ==================== OAuth Flow ====================

    def get_login_url(self) -> tuple[str, str]:
        """
        Generate Hospitable OAuth login URL.

        Returns:
            Tuple of (authorization_url, state_token)
        """
        state = generate_state_token()
        url = hospitable_client.get_authorization_url(state)
        return url, state

    async def handle_oauth_callback(
        self,
        code: str,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> tuple[Host, str]:
        """
        Handle OAuth callback - exchange code, create/update host, create session.

        Args:
            code: Authorization code from Hospitable
            user_agent: Client user agent
            ip_address: Client IP address

        Returns:
            Tuple of (Host, access_token)

        Raises:
            AuthError: If authentication fails
        """
        try:
            # Exchange code for tokens
            token_response = await hospitable_client.exchange_code(code)

            # Get user profile
            user = await hospitable_client.get_user_profile(token_response.access_token)

            # Create or update host
            host = await self._get_or_create_host(
                hospitable_user_id=user.id,
                email=user.email,
                name=user.name,
                avatar_url=user.avatar_url,
            )

            # Store Hospitable tokens (encrypted)
            await self._store_hospitable_tokens(
                host_id=host.id,  # type: ignore[arg-type]
                token_response=token_response,
            )

            # Create session and JWT
            access_token = await self._create_session(
                host_id=host.id,  # type: ignore[arg-type]
                user_agent=user_agent,
                ip_address=ip_address,
            )

            # Update last login
            host.last_login_at = datetime.now(timezone.utc)
            await self.db.commit()

            return host, access_token

        except HospitableAPIError as e:
            raise AuthError(f"Hospitable authentication failed: {e}") from e

    # ==================== Session Management ====================

    async def _create_session(
        self,
        host_id: UUID,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> str:
        """
        Create a new session and return JWT access token.

        Args:
            host_id: Host's UUID
            user_agent: Client user agent
            ip_address: Client IP address

        Returns:
            JWT access token
        """
        # Create JWT
        expires_delta = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": str(host_id), "type": "access"},
            expires_delta=expires_delta,
        )

        # Store session
        session = Session(
            host_id=host_id,
            token_hash=hash_token(access_token),
            user_agent=user_agent,
            ip_address=ip_address,
            expires_at=datetime.now(timezone.utc) + expires_delta,
        )
        self.db.add(session)
        await self.db.flush()

        return access_token

    async def validate_session(self, token: str) -> Host | None:
        """
        Validate a session token and return the associated host.

        Args:
            token: JWT access token

        Returns:
            Host if valid, None otherwise
        """
        token_hash = hash_token(token)

        # Find session by token hash
        result = await self.db.execute(
            select(Session)
            .where(Session.token_hash == token_hash)
            .where(Session.revoked_at.is_(None))
            .where(Session.expires_at > datetime.now(timezone.utc))
        )
        session = result.scalar_one_or_none()

        if not session:
            return None

        # Get host
        host_result = await self.db.execute(
            select(Host)
            .where(Host.id == session.host_id)
            .where(Host.deleted_at.is_(None))
        )
        return host_result.scalar_one_or_none()

    async def revoke_session(self, token: str) -> bool:
        """
        Revoke a session (logout).

        Args:
            token: JWT access token

        Returns:
            True if session was revoked, False if not found
        """
        token_hash = hash_token(token)

        result = await self.db.execute(
            select(Session).where(Session.token_hash == token_hash)
        )
        session = result.scalar_one_or_none()

        if session:
            session.revoked_at = datetime.now(timezone.utc)
            await self.db.commit()
            return True

        return False

    async def revoke_all_sessions(self, host_id: UUID) -> int:
        """
        Revoke all sessions for a host.

        Args:
            host_id: Host's UUID

        Returns:
            Number of sessions revoked
        """
        result = await self.db.execute(
            select(Session)
            .where(Session.host_id == host_id)
            .where(Session.revoked_at.is_(None))
        )
        sessions = result.scalars().all()

        now = datetime.now(timezone.utc)
        for session in sessions:
            session.revoked_at = now

        await self.db.commit()
        return len(sessions)

    # ==================== Host Management ====================

    async def _get_or_create_host(
        self,
        hospitable_user_id: str,
        email: str,
        name: str,
        avatar_url: str | None = None,
    ) -> Host:
        """
        Get existing host or create new one.

        Args:
            hospitable_user_id: User ID from Hospitable
            email: Host's email
            name: Host's name
            avatar_url: Profile photo URL

        Returns:
            Host instance
        """
        # Try to find existing host
        result = await self.db.execute(
            select(Host).where(Host.hospitable_user_id == hospitable_user_id)
        )
        host = result.scalar_one_or_none()

        if host:
            # Update profile info
            host.email = email
            host.name = name
            host.avatar_url = avatar_url
            host.updated_at = datetime.now(timezone.utc)
        else:
            # Create new host
            host = Host(
                hospitable_user_id=hospitable_user_id,
                email=email,
                name=name,
                avatar_url=avatar_url,
            )
            self.db.add(host)

        await self.db.flush()
        return host

    async def get_host_by_id(self, host_id: UUID) -> Host | None:
        """Get host by ID."""
        result = await self.db.execute(
            select(Host)
            .where(Host.id == host_id)
            .where(Host.deleted_at.is_(None))
        )
        return result.scalar_one_or_none()

    # ==================== Token Management ====================

    async def _store_hospitable_tokens(
        self,
        host_id: UUID,
        token_response,
    ) -> HospitableToken:
        """
        Store or update Hospitable OAuth tokens (encrypted).

        Args:
            host_id: Host's UUID
            token_response: Token response from Hospitable

        Returns:
            HospitableToken instance
        """
        # Find existing token
        result = await self.db.execute(
            select(HospitableToken).where(HospitableToken.host_id == host_id)
        )
        token = result.scalar_one_or_none()

        # Encrypt tokens
        encrypted_access = encrypt_token(token_response.access_token)
        encrypted_refresh = encrypt_token(token_response.refresh_token)

        if token:
            # Update existing
            token.access_token = encrypted_access
            token.refresh_token = encrypted_refresh
            token.token_type = token_response.token_type
            token.access_expires_at = token_response.access_expires_at
            token.scope = token_response.scope
            token.updated_at = datetime.now(timezone.utc)
        else:
            # Create new
            token = HospitableToken(
                host_id=host_id,
                access_token=encrypted_access,
                refresh_token=encrypted_refresh,
                token_type=token_response.token_type,
                access_expires_at=token_response.access_expires_at,
                scope=token_response.scope,
            )
            self.db.add(token)

        await self.db.flush()
        return token

    async def get_hospitable_access_token(self, host_id: UUID) -> str | None:
        """
        Get decrypted Hospitable access token for a host.

        Automatically refreshes if expired.

        Args:
            host_id: Host's UUID

        Returns:
            Decrypted access token, or None if not found
        """
        result = await self.db.execute(
            select(HospitableToken).where(HospitableToken.host_id == host_id)
        )
        token = result.scalar_one_or_none()

        if not token:
            return None

        # Check if token needs refresh
        if token.access_expires_at <= datetime.now(timezone.utc):
            await self._refresh_hospitable_token(token)

        # Update last used
        token.last_used_at = datetime.now(timezone.utc)
        await self.db.commit()

        return decrypt_token(token.access_token)

    async def _refresh_hospitable_token(self, token: HospitableToken) -> None:
        """
        Refresh a Hospitable token.

        Args:
            token: HospitableToken to refresh
        """
        try:
            refresh_token = decrypt_token(token.refresh_token)
            new_tokens = await hospitable_client.refresh_tokens(refresh_token)

            token.access_token = encrypt_token(new_tokens.access_token)
            token.refresh_token = encrypt_token(new_tokens.refresh_token)
            token.access_expires_at = new_tokens.access_expires_at
            token.last_refresh_at = datetime.now(timezone.utc)
            token.updated_at = datetime.now(timezone.utc)

            await self.db.flush()
        except HospitableAPIError as e:
            # Token refresh failed - user needs to re-authenticate
            raise AuthError(f"Token refresh failed: {e}") from e
