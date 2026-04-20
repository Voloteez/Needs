"""
Middleware for the FastAPI application.
"""

from middleware.middleware import setup_middleware, rate_limiter

__all__ = [
    "setup_middleware",
    "rate_limiter",
]
