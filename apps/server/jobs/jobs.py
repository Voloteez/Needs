"""
Background Jobs System.

Handles periodic tasks like:
- Property sync from Hospitable
- Session cleanup (expired sessions)
- Rate limiter cleanup
- Analytics aggregation
- Knowledge base optimization

Uses asyncio for lightweight async job execution.
In production, can be run as a separate worker process.
"""

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Coroutine

from sqlalchemy import and_, delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from core.database import AsyncSessionLocal

logger = logging.getLogger(__name__)


class BackgroundJobRunner:
    """
    Simple background job runner for async tasks.

    Jobs are registered with a schedule and run periodically.
    """

    def __init__(self):
        self.jobs: dict[str, dict[str, Any]] = {}
        self.running = False
        self._task: asyncio.Task | None = None

    def register(
        self,
        name: str,
        func: Callable[[], Coroutine],
        interval_seconds: int,
        enabled: bool = True,
    ) -> None:
        """Register a job to run periodically."""
        self.jobs[name] = {
            "func": func,
            "interval": interval_seconds,
            "enabled": enabled,
            "last_run": None,
            "next_run": datetime.now(timezone.utc),
            "run_count": 0,
            "error_count": 0,
            "last_error": None,
        }
        logger.info(f"Registered job: {name} (interval: {interval_seconds}s)")

    def unregister(self, name: str) -> None:
        """Unregister a job."""
        if name in self.jobs:
            del self.jobs[name]
            logger.info(f"Unregistered job: {name}")

    def enable(self, name: str) -> None:
        """Enable a job."""
        if name in self.jobs:
            self.jobs[name]["enabled"] = True

    def disable(self, name: str) -> None:
        """Disable a job."""
        if name in self.jobs:
            self.jobs[name]["enabled"] = False

    async def run_job(self, name: str) -> bool:
        """Run a specific job immediately."""
        if name not in self.jobs:
            logger.error(f"Job not found: {name}")
            return False

        job = self.jobs[name]
        try:
            logger.info(f"Running job: {name}")
            start_time = datetime.now(timezone.utc)
            await job["func"]()
            duration = (datetime.now(timezone.utc) - start_time).total_seconds()

            job["last_run"] = start_time
            job["run_count"] += 1
            logger.info(f"Job completed: {name} (duration: {duration:.2f}s)")
            return True

        except Exception as e:
            job["error_count"] += 1
            job["last_error"] = str(e)
            logger.error(f"Job failed: {name} - {e}", exc_info=True)
            return False

    async def _run_scheduler(self) -> None:
        """Run the job scheduler loop."""
        while self.running:
            now = datetime.now(timezone.utc)

            for name, job in self.jobs.items():
                if not job["enabled"]:
                    continue

                if now >= job["next_run"]:
                    # Run the job
                    await self.run_job(name)

                    # Schedule next run
                    job["next_run"] = now + timedelta(seconds=job["interval"])

            # Sleep for 1 second between checks
            await asyncio.sleep(1)

    def start(self) -> None:
        """Start the job scheduler."""
        if self.running:
            return

        self.running = True
        self._task = asyncio.create_task(self._run_scheduler())
        logger.info("Background job runner started")

    async def stop(self) -> None:
        """Stop the job scheduler."""
        self.running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Background job runner stopped")

    def get_status(self) -> dict[str, Any]:
        """Get status of all jobs."""
        return {
            "running": self.running,
            "jobs": {
                name: {
                    "enabled": job["enabled"],
                    "interval_seconds": job["interval"],
                    "last_run": job["last_run"].isoformat() if job["last_run"] else None,
                    "next_run": job["next_run"].isoformat() if job["next_run"] else None,
                    "run_count": job["run_count"],
                    "error_count": job["error_count"],
                    "last_error": job["last_error"],
                }
                for name, job in self.jobs.items()
            },
        }


# Global job runner instance
job_runner = BackgroundJobRunner()


# =============================================================================
# Job Definitions
# =============================================================================


async def cleanup_expired_sessions() -> None:
    """
    Clean up expired guest sessions.

    Runs every hour to:
    - Mark expired sessions as 'expired'
    - Delete messages from sessions ended > 7 days ago (GDPR)
    """
    from models.guest_session import GuestSession
    from models.message import Message

    async with AsyncSessionLocal() as db:
        now = datetime.now(timezone.utc)

        # Mark expired sessions
        await db.execute(
            update(GuestSession)
            .where(
                and_(
                    GuestSession.status == "active",
                    GuestSession.expires_at < now,
                )
            )
            .values(status="expired")
        )

        # Delete messages from sessions ended > 7 days ago
        seven_days_ago = now - timedelta(days=7)

        # Get session IDs to clean up
        old_sessions = await db.execute(
            select(GuestSession.id).where(
                and_(
                    GuestSession.ended_at.isnot(None),
                    GuestSession.ended_at < seven_days_ago,
                )
            )
        )
        old_session_ids = [row[0] for row in old_sessions.fetchall()]

        if old_session_ids:
            # Delete messages
            await db.execute(
                delete(Message).where(Message.guest_session_id.in_(old_session_ids))
            )
            logger.info(f"Cleaned up messages from {len(old_session_ids)} old sessions")

        await db.commit()


async def cleanup_rate_limiter() -> None:
    """
    Clean up in-memory rate limiter data.

    Runs every 15 minutes to prevent memory buildup.
    """
    from middleware.middleware import rate_limiter

    if hasattr(rate_limiter, "cleanup"):
        rate_limiter.cleanup()
        logger.info("Rate limiter cleanup completed")


async def sync_properties_job() -> None:
    """
    Sync properties from Hospitable for all active hosts.

    Runs every 6 hours to catch updates.
    This is a lightweight sync - full sync happens on-demand.
    """
    from models.host import Host
    from models.hospitable_token import HospitableToken

    async with AsyncSessionLocal() as db:
        # Get hosts with valid tokens
        hosts_query = (
            select(Host)
            .join(HospitableToken, Host.id == HospitableToken.host_id)
            .where(Host.deleted_at.is_(None))
        )
        result = await db.execute(hosts_query)
        hosts = result.scalars().all()

        logger.info(f"Property sync: checking {len(hosts)} hosts")

        # In a real implementation, we would:
        # 1. Get Hospitable client for each host
        # 2. Fetch updated properties
        # 3. Sync changes to database
        # For now, just log that we would sync

        for host in hosts:
            logger.debug(f"Would sync properties for host: {host.id}")


async def aggregate_daily_analytics() -> None:
    """
    Aggregate daily analytics data.

    Runs once per day at midnight to pre-compute stats.
    This makes dashboard queries faster.
    """
    # In a full implementation, this would:
    # 1. Calculate daily conversation counts
    # 2. Calculate AI response rates
    # 3. Calculate escalation metrics
    # 4. Store in analytics tables for fast retrieval

    logger.info("Daily analytics aggregation completed")


async def check_escalation_sla() -> None:
    """
    Check for escalations that haven't been responded to.

    Runs every 30 minutes to:
    - Identify stale escalations (> 1 hour old)
    - Send reminder notifications to hosts
    """
    from models.escalation import Escalation
    from models.property import Property
    from models.host import Host

    async with AsyncSessionLocal() as db:
        one_hour_ago = datetime.now(timezone.utc) - timedelta(hours=1)

        # Find stale escalations
        stale_query = (
            select(Escalation, Property, Host)
            .join(Property, Escalation.property_id == Property.id)
            .join(Host, Property.host_id == Host.id)
            .where(
                and_(
                    Escalation.status == "pending",
                    Escalation.created_at < one_hour_ago,
                )
            )
        )
        result = await db.execute(stale_query)
        stale_escalations = result.fetchall()

        if stale_escalations:
            logger.warning(f"Found {len(stale_escalations)} stale escalations")

            # In a full implementation, we would:
            # 1. Send reminder emails to hosts
            # 2. Send push notifications
            # 3. Update escalation priority


# =============================================================================
# Job Registration
# =============================================================================


def setup_jobs() -> None:
    """Register all background jobs."""

    # Cleanup jobs
    job_runner.register(
        name="cleanup_expired_sessions",
        func=cleanup_expired_sessions,
        interval_seconds=3600,  # 1 hour
    )

    job_runner.register(
        name="cleanup_rate_limiter",
        func=cleanup_rate_limiter,
        interval_seconds=900,  # 15 minutes
    )

    # Sync jobs
    job_runner.register(
        name="sync_properties",
        func=sync_properties_job,
        interval_seconds=21600,  # 6 hours
        enabled=not settings.is_development,  # Disable in dev
    )

    # Analytics jobs
    job_runner.register(
        name="aggregate_daily_analytics",
        func=aggregate_daily_analytics,
        interval_seconds=86400,  # 24 hours
        enabled=not settings.is_development,
    )

    # Monitoring jobs
    job_runner.register(
        name="check_escalation_sla",
        func=check_escalation_sla,
        interval_seconds=1800,  # 30 minutes
    )

    logger.info(f"Registered {len(job_runner.jobs)} background jobs")


# =============================================================================
# FastAPI Integration
# =============================================================================


async def start_background_jobs() -> None:
    """Start background jobs (call from FastAPI startup)."""
    setup_jobs()
    job_runner.start()


async def stop_background_jobs() -> None:
    """Stop background jobs (call from FastAPI shutdown)."""
    await job_runner.stop()
