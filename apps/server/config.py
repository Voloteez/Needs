"""
NEEDS Configuration

Loads settings from environment variables with validation.
Per 04-architecture.md environment variables specification.
"""

from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",  # Ignore extra env vars not defined in Settings
    )

    # Environment
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"

    # Database
    DATABASE_URL: str
    REDIS_URL: str = "redis://localhost:6379"

    # Security (per 07-security.md)
    JWT_SECRET: str = ""  # 256-bit secret for JWT signing
    ENCRYPTION_KEY: str = ""  # 32-byte key for Fernet encryption

    # Legacy fallback - will be removed
    SECRET_KEY: str = ""

    # JWT Configuration
    JWT_EXPIRY_HOURS: int = 24
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Hospitable Connect (bridge to Airbnb — not Public API)
    # Apply at: https://form.typeform.com/to/YRjw7Sfl
    # Contact: team-connect@hospitable.com
    HOSPITABLE_CLIENT_ID: str = ""
    HOSPITABLE_CLIENT_SECRET: str = ""
    HOSPITABLE_REDIRECT_URI: str = "http://localhost:8000/v1/auth/hospitable/callback"
    HOSPITABLE_WEBHOOK_SECRET: str = ""

    # AI Services
    GEMINI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""  # Claude API for guide generation

    # Places & Recommendations APIs
    FOURSQUARE_API_KEY: str = ""
    TRIPADVISOR_API_KEY: str = ""
    GEOAPIFY_API_KEY: str = ""

    # Email (Resend)
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "alerts@needs.app"

    # Storage (Cloudflare R2)
    R2_ACCOUNT_ID: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_BUCKET_NAME: str = "needs-uploads"

    # Frontend URLs (for CORS)
    HOST_WEB_URL: str = "http://localhost:3000"
    GUEST_WEB_URL: str = "http://localhost:3001"

    # Legacy URLs - will be migrated
    BACKEND_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def jwt_secret(self) -> str:
        """Get JWT secret, falling back to SECRET_KEY for backwards compatibility."""
        return self.JWT_SECRET or self.SECRET_KEY

    @property
    def encryption_key(self) -> str:
        """Get encryption key for Fernet, falling back to derived key from SECRET_KEY."""
        return self.ENCRYPTION_KEY or self.SECRET_KEY


# Global settings instance
settings = Settings()
