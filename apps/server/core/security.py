"""
Security utilities - JWT, encryption, password hashing.

Per 07-security.md specifications:
- JWT: HS256, 24-hour expiry for hosts
- Encryption: AES-256 via Fernet for OAuth tokens
- Password hashing: bcrypt with 12 rounds
"""

import base64
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from cryptography.fernet import Fernet
from jose import JWTError, jwt

from config import settings

# JWT Configuration (per 07-security.md)
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 24

# Fernet key for encryption
# Use ENCRYPTION_KEY if available, otherwise derive from SECRET_KEY
def _get_fernet() -> Fernet:
    """Get Fernet instance for encryption/decryption."""
    key = settings.encryption_key
    if len(key) == 44 and key.endswith("="):
        # Already a valid Fernet key
        return Fernet(key.encode())
    else:
        # Derive a key from the secret
        key_bytes = hashlib.sha256(key.encode()).digest()
        fernet_key = base64.urlsafe_b64encode(key_bytes)
        return Fernet(fernet_key)


_fernet = _get_fernet()


# =============================================================================
# JWT Functions
# =============================================================================

def create_jwt_token(
    data: dict,
    token_type: str = "host",
    expires_delta: timedelta | None = None,
) -> str:
    """
    Create a JWT token.

    Args:
        data: Payload data to encode (must include 'sub' with user ID)
        token_type: Type of token ('host' or 'guest')
        expires_delta: Optional custom expiration time

    Returns:
        Encoded JWT string
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(hours=JWT_EXPIRY_HOURS)
    )
    to_encode.update({
        "type": token_type,
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    })
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=JWT_ALGORITHM)


def decode_jwt_token(token: str) -> dict | None:
    """
    Decode and validate a JWT token.

    Args:
        token: The JWT string to decode

    Returns:
        Decoded payload dict, or None if invalid/expired
    """
    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[JWT_ALGORITHM]
        )
        return payload
    except JWTError:
        return None


# Legacy aliases for backwards compatibility
create_access_token = create_jwt_token
decode_access_token = decode_jwt_token


# =============================================================================
# Password Hashing (bcrypt, 12 rounds per 07-security.md)
# =============================================================================

def hash_password(password: str) -> str:
    """
    Hash a password using bcrypt.

    Args:
        password: The plaintext password

    Returns:
        bcrypt hash string
    """
    return bcrypt.hashpw(
        password.encode(),
        bcrypt.gensalt(rounds=12)
    ).decode()


def verify_password(password: str, hashed: str) -> bool:
    """
    Verify a password against its bcrypt hash.

    Args:
        password: The plaintext password to verify
        hashed: The bcrypt hash to check against

    Returns:
        True if password matches, False otherwise
    """
    return bcrypt.checkpw(password.encode(), hashed.encode())


# =============================================================================
# Token Hashing (for storage/lookup)
# =============================================================================

def hash_token(token: str) -> str:
    """
    Create a SHA256 hash of a token for storage.

    Args:
        token: The token to hash

    Returns:
        Hex-encoded hash string
    """
    return hashlib.sha256(token.encode()).hexdigest()


# =============================================================================
# OAuth State Token
# =============================================================================

def generate_state_token() -> str:
    """
    Generate a cryptographically secure state token for OAuth.

    Returns:
        URL-safe random string
    """
    return secrets.token_urlsafe(32)


def generate_otp(length: int = 6) -> str:
    """
    Generate a random OTP code.

    Args:
        length: Length of OTP (default 6)

    Returns:
        Numeric OTP string
    """
    return "".join(secrets.choice("0123456789") for _ in range(length))


# =============================================================================
# Encryption (Fernet/AES-256 for OAuth tokens)
# =============================================================================

def encrypt_token(plaintext: str) -> str:
    """
    Encrypt a token for secure storage (e.g., OAuth tokens).

    Args:
        plaintext: The token to encrypt

    Returns:
        Encrypted string (Fernet token)
    """
    return _fernet.encrypt(plaintext.encode()).decode()


def decrypt_token(ciphertext: str) -> str:
    """
    Decrypt a stored token.

    Args:
        ciphertext: The encrypted token

    Returns:
        Decrypted plaintext string
    """
    return _fernet.decrypt(ciphertext.encode()).decode()
