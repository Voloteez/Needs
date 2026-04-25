"""
Health check endpoints for monitoring and orchestration.

These endpoints are used by:
- Load balancers (readiness/liveness probes)
- Monitoring systems (full health check)
- Kubernetes/Docker orchestration

Note: Health endpoints don't use /v1 prefix - they're infrastructure, not API.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from core.database import get_db

router = APIRouter(tags=["Health"])


async def check_database(db: AsyncSession) -> tuple[str, str | None]:
    """
    Check database connectivity.

    Returns:
        Tuple of (status, error_message)
    """
    try:
        await db.execute(text("SELECT 1"))
        return ("ok", None)
    except Exception as e:
        return ("error", str(e))


async def check_redis() -> tuple[str, str | None]:
    """
    Check Redis connectivity.

    Returns:
        Tuple of (status, error_message)
    """
    try:
        import redis.asyncio as redis

        client = redis.from_url(settings.REDIS_URL)
        await client.ping()
        await client.close()
        return ("ok", None)
    except ImportError:
        # Redis client not installed - skip check in development
        return ("skipped", "redis client not installed")
    except Exception as e:
        return ("error", str(e))


@router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    """
    Full health check endpoint.

    Checks all dependencies (database, redis) and returns overall status.

    Returns:
        - 200 with status "healthy" if all checks pass
        - 503 with status "degraded" if any check fails
    """
    checks: dict[str, str | None] = {}
    all_healthy = True

    # Check database
    db_status, db_error = await check_database(db)
    checks["database"] = db_status
    if db_status == "error":
        all_healthy = False
        checks["database_error"] = db_error

    # Check Redis
    redis_status, redis_error = await check_redis()
    checks["redis"] = redis_status
    if redis_status == "error":
        all_healthy = False
        checks["redis_error"] = redis_error

    response = {
        "status": "healthy" if all_healthy else "degraded",
        "checks": checks,
        "environment": settings.ENVIRONMENT,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    if all_healthy:
        return response
    else:
        # Return 503 for degraded status
        from fastapi.responses import JSONResponse
        return JSONResponse(status_code=503, content=response)


@router.get("/health/ready")
async def readiness_probe(db: AsyncSession = Depends(get_db)):
    """
    Readiness probe for orchestration systems.

    Indicates whether the application is ready to receive traffic.
    Used by Kubernetes readinessProbe, load balancers, etc.

    Checks:
        - Database connection is working

    Returns:
        - 200 if ready to receive traffic
        - 503 if not ready
    """
    db_status, _ = await check_database(db)

    if db_status == "ok":
        return {"ready": True}
    else:
        from fastapi.responses import JSONResponse
        return JSONResponse(
            status_code=503,
            content={"ready": False, "reason": "database unavailable"}
        )


@router.get("/health/live")
async def liveness_probe():
    """
    Liveness probe for orchestration systems.

    Indicates whether the application is running and should not be restarted.
    Used by Kubernetes livenessProbe.

    This is a simple check - if the server responds, it's alive.
    Complex dependency checks belong in readiness probe.

    Returns:
        - 200 always (if server is running)
    """
    return {"alive": True}
