"""
NEEDS Backend API

FastAPI application entry point.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from middleware.middleware import setup_middleware
from jobs.jobs import start_background_jobs, stop_background_jobs


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    await start_background_jobs()
    yield
    # Shutdown
    await stop_background_jobs()

# Create FastAPI application
app = FastAPI(
    title="NEEDS API",
    description="AI-powered property concierge for vacation rental hosts",
    version="0.1.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
    lifespan=lifespan,
)

# Configure CORS (per 04-architecture.md)
ALLOWED_ORIGINS = [
    settings.HOST_WEB_URL,
    settings.GUEST_WEB_URL,
]
if settings.is_development:
    ALLOWED_ORIGINS.extend([
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:5173",
        settings.FRONTEND_URL,
    ])

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
    max_age=3600,
)

# Setup custom middleware (logging, exception handlers)
setup_middleware(app)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "NEEDS API",
        "version": "0.1.0",
        "docs": "/docs" if settings.ENVIRONMENT == "development" else None,
    }


# Include routers
from routes import (
    auth_router,
    properties_router,
    knowledge_router,
    chat_router,
    escalations_router,
    health_router,
    guest_router,
    webhooks_router,
    analytics_router,
    settings_router,
    conversations_router,
    ws_router,
    ai_router,
    guides_router,
)

# Health endpoints (no version prefix - infrastructure endpoints)
app.include_router(health_router)

# API v1 endpoints
app.include_router(auth_router, prefix="/v1/auth", tags=["Authentication"])
app.include_router(properties_router, prefix="/v1/properties", tags=["Properties"])
app.include_router(knowledge_router, prefix="/v1/properties", tags=["Knowledge"])
app.include_router(chat_router, prefix="/v1/guest", tags=["Guest Chat"])
app.include_router(escalations_router, prefix="/v1/escalations", tags=["Escalations"])
app.include_router(guest_router, prefix="/v1", tags=["Guest"])
app.include_router(webhooks_router, prefix="/v1", tags=["Webhooks"])
app.include_router(analytics_router, prefix="/v1", tags=["Analytics"])
app.include_router(settings_router, prefix="/v1", tags=["Settings"])
app.include_router(conversations_router, prefix="/v1", tags=["Conversations"])
app.include_router(ws_router, prefix="/v1", tags=["WebSocket"])
app.include_router(ai_router, prefix="/v1/ai", tags=["AI Generation"])
app.include_router(guides_router, prefix="/v1/guides", tags=["Guides"])
