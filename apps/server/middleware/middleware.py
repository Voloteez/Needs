"""
Middleware for NEEDS API.

Includes request logging, rate limiting, and error handling.
Per 07-security.md - Rate limiting and request validation.
"""

import time
import logging
from typing import Callable
from collections.abc import Awaitable

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from config import settings
from core.exceptions import NexusError

logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log all incoming requests with timing information."""

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        start_time = time.time()

        # Process request
        response = await call_next(request)

        # Calculate duration
        duration_ms = (time.time() - start_time) * 1000

        # Log request (skip health checks to reduce noise)
        if not request.url.path.startswith("/health"):
            logger.info(
                "Request completed",
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status": response.status_code,
                    "duration_ms": round(duration_ms, 2),
                    "client_ip": request.client.host if request.client else None,
                },
            )

        # Add timing header
        response.headers["X-Response-Time"] = f"{duration_ms:.2f}ms"

        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """
    Rate limiting middleware.

    Uses Redis in production, in-memory for development.
    """

    # Default rate limits
    DEFAULT_REQUESTS_PER_MINUTE = 60
    DEFAULT_REQUESTS_PER_HOUR = 1000

    # Endpoint-specific limits
    ENDPOINT_LIMITS = {
        # Guest chat - limit to prevent abuse
        "/v1/guest/chat": {"per_minute": 20, "per_hour": 200},
        # OTP verification - strict limit to prevent brute force
        "/v1/guest/verify-otp": {"per_minute": 5, "per_hour": 20},
        # Login attempts
        "/v1/guest/login": {"per_minute": 10, "per_hour": 50},
        "/v1/auth/callback": {"per_minute": 10, "per_hour": 50},
        # Property sync - expensive operation
        "/v1/properties/sync": {"per_minute": 2, "per_hour": 10},
        # Webhooks - higher limit for external services
        "/v1/webhooks/hospitable": {"per_minute": 100, "per_hour": 1000},
    }

    # Paths to skip rate limiting
    SKIP_PATHS = {
        "/health",
        "/docs",
        "/redoc",
        "/openapi.json",
    }

    def __init__(self, app, rate_limiter: "RateLimiter"):
        super().__init__(app)
        self.rate_limiter = rate_limiter

    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        # Skip rate limiting for certain paths
        path = request.url.path
        if any(path.startswith(skip) for skip in self.SKIP_PATHS):
            return await call_next(request)

        # Get client identifier
        client_key = self._get_client_key(request)

        # Get rate limits for this endpoint
        limits = self._get_limits(path)

        # Check rate limit
        is_limited, retry_after = await self.rate_limiter.check_rate_limit(
            key=client_key,
            endpoint=path,
            max_per_minute=limits["per_minute"],
            max_per_hour=limits["per_hour"],
        )

        if is_limited:
            logger.warning(
                "Rate limit exceeded",
                extra={
                    "client_key": client_key,
                    "path": path,
                    "retry_after": retry_after,
                },
            )
            return JSONResponse(
                status_code=429,
                content={
                    "error": {
                        "code": "RATE_LIMITED",
                        "message": "Too many requests. Please try again later.",
                        "details": {"retry_after_seconds": retry_after},
                    }
                },
                headers={"Retry-After": str(retry_after)},
            )

        return await call_next(request)

    def _get_client_key(self, request: Request) -> str:
        """Get unique client identifier for rate limiting."""
        # Try to get authenticated user ID
        user_id = getattr(request.state, "user_id", None)
        if user_id:
            return f"user:{user_id}"

        # Fall back to IP address
        if request.client:
            return f"ip:{request.client.host}"

        return "unknown"

    def _get_limits(self, path: str) -> dict[str, int]:
        """Get rate limits for a specific endpoint."""
        # Check for exact match
        if path in self.ENDPOINT_LIMITS:
            return self.ENDPOINT_LIMITS[path]

        # Check for prefix match
        for endpoint, limits in self.ENDPOINT_LIMITS.items():
            if path.startswith(endpoint):
                return limits

        return {
            "per_minute": self.DEFAULT_REQUESTS_PER_MINUTE,
            "per_hour": self.DEFAULT_REQUESTS_PER_HOUR,
        }


def exception_handler_middleware(app: FastAPI) -> None:
    """Register exception handlers for custom exceptions."""

    @app.exception_handler(NexusError)
    async def nexus_error_handler(request: Request, exc: NexusError) -> JSONResponse:
        """Handle all NexusError exceptions."""
        logger.warning(
            "Application error",
            extra={
                "error_code": exc.code,
                "error_message": exc.message,
                "path": request.url.path,
                "details": exc.details,
            },
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": exc.to_dict()},
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        """Handle unexpected exceptions."""
        logger.error(
            "Unexpected error",
            extra={
                "error": str(exc),
                "error_type": type(exc).__name__,
                "path": request.url.path,
            },
            exc_info=True,
        )

        # Don't expose internal errors in production
        if settings.is_production:
            return JSONResponse(
                status_code=500,
                content={
                    "error": {
                        "code": "INTERNAL_ERROR",
                        "message": "An unexpected error occurred",
                    }
                },
            )

        # In development, include error details
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": str(exc),
                    "details": {"type": type(exc).__name__},
                }
            },
        )


def setup_middleware(app: FastAPI) -> None:
    """Configure all middleware for the application."""
    # Get rate limiter (Redis or in-memory based on environment)
    limiter = get_rate_limiter()

    # Rate limiting
    app.add_middleware(RateLimitMiddleware, rate_limiter=limiter)

    # Request logging
    app.add_middleware(RequestLoggingMiddleware)

    # Exception handlers
    exception_handler_middleware(app)


# =============================================================================
# Rate Limiting Implementations
# =============================================================================


class RateLimiter:
    """Base rate limiter interface."""

    async def check_rate_limit(
        self,
        key: str,
        endpoint: str,
        max_per_minute: int,
        max_per_hour: int,
    ) -> tuple[bool, int]:
        """
        Check if a request should be rate limited.

        Returns:
            Tuple of (is_limited, retry_after_seconds)
        """
        raise NotImplementedError


class InMemoryRateLimiter(RateLimiter):
    """
    Simple in-memory rate limiter.

    Note: This is suitable for development/single-instance deployments.
    For production with multiple instances, use Redis-based rate limiting.
    """

    def __init__(self):
        self._requests: dict[str, list[float]] = {}

    async def check_rate_limit(
        self,
        key: str,
        endpoint: str,
        max_per_minute: int,
        max_per_hour: int,
    ) -> tuple[bool, int]:
        """Check rate limit using in-memory storage."""
        now = time.time()
        full_key = f"{key}:{endpoint}"

        # Get existing requests for this key
        if full_key not in self._requests:
            self._requests[full_key] = []

        # Filter to only requests within the hour
        hour_ago = now - 3600
        self._requests[full_key] = [
            ts for ts in self._requests[full_key] if ts > hour_ago
        ]

        # Count requests in last minute and hour
        minute_ago = now - 60
        requests_last_minute = sum(1 for ts in self._requests[full_key] if ts > minute_ago)
        requests_last_hour = len(self._requests[full_key])

        # Check minute limit
        if requests_last_minute >= max_per_minute:
            retry_after = 60 - int(now - min(ts for ts in self._requests[full_key] if ts > minute_ago))
            return True, max(1, retry_after)

        # Check hour limit
        if requests_last_hour >= max_per_hour:
            retry_after = 3600 - int(now - min(self._requests[full_key]))
            return True, max(1, retry_after)

        # Record this request
        self._requests[full_key].append(now)
        return False, 0

    def cleanup(self) -> None:
        """Remove expired entries to prevent memory buildup."""
        now = time.time()
        hour_ago = now - 3600
        self._requests = {
            k: [ts for ts in v if ts > hour_ago]
            for k, v in self._requests.items()
            if any(ts > hour_ago for ts in v)
        }


class RedisRateLimiter(RateLimiter):
    """
    Redis-based rate limiter for production.

    Uses sliding window algorithm with Redis sorted sets.
    """

    def __init__(self, redis_url: str):
        import redis.asyncio as redis
        self.redis = redis.from_url(redis_url, decode_responses=True)

    async def check_rate_limit(
        self,
        key: str,
        endpoint: str,
        max_per_minute: int,
        max_per_hour: int,
    ) -> tuple[bool, int]:
        """Check rate limit using Redis."""
        now = time.time()
        minute_key = f"ratelimit:minute:{key}:{endpoint}"
        hour_key = f"ratelimit:hour:{key}:{endpoint}"

        pipe = self.redis.pipeline()

        # Clean old entries and count recent ones for minute window
        minute_ago = now - 60
        pipe.zremrangebyscore(minute_key, 0, minute_ago)
        pipe.zcard(minute_key)

        # Clean old entries and count recent ones for hour window
        hour_ago = now - 3600
        pipe.zremrangebyscore(hour_key, 0, hour_ago)
        pipe.zcard(hour_key)

        results = await pipe.execute()
        requests_last_minute = results[1]
        requests_last_hour = results[3]

        # Check minute limit
        if requests_last_minute >= max_per_minute:
            # Get oldest request in minute window to calculate retry
            oldest = await self.redis.zrange(minute_key, 0, 0, withscores=True)
            if oldest:
                retry_after = 60 - int(now - oldest[0][1])
                return True, max(1, retry_after)
            return True, 60

        # Check hour limit
        if requests_last_hour >= max_per_hour:
            oldest = await self.redis.zrange(hour_key, 0, 0, withscores=True)
            if oldest:
                retry_after = 3600 - int(now - oldest[0][1])
                return True, max(1, retry_after)
            return True, 3600

        # Record this request in both windows
        pipe = self.redis.pipeline()
        pipe.zadd(minute_key, {str(now): now})
        pipe.expire(minute_key, 120)  # Expire after 2 minutes
        pipe.zadd(hour_key, {str(now): now})
        pipe.expire(hour_key, 7200)  # Expire after 2 hours
        await pipe.execute()

        return False, 0

    async def close(self):
        """Close Redis connection."""
        await self.redis.close()


def get_rate_limiter() -> RateLimiter:
    """
    Get the appropriate rate limiter based on environment.

    Returns Redis limiter in production, in-memory for development.
    """
    if settings.is_production and settings.REDIS_URL:
        try:
            return RedisRateLimiter(settings.REDIS_URL)
        except Exception as e:
            logger.warning(f"Failed to connect to Redis for rate limiting: {e}")
            logger.warning("Falling back to in-memory rate limiter")

    return InMemoryRateLimiter()


# Global rate limiter instance (for use as dependency)
rate_limiter = InMemoryRateLimiter()
