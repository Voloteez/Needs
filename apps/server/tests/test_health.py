"""
Health check endpoint tests.

Per 08-quality-operations.md specifications.
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient):
    """Test that health endpoint returns healthy status."""
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "checks" in data
    assert "timestamp" in data


@pytest.mark.asyncio
async def test_health_check_environment(client: AsyncClient):
    """Test that health endpoint includes environment info."""
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["environment"] == "development"
