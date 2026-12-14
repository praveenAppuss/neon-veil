from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_v1_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.core.rate_limit import SlidingWindowRateLimiter
from app.db.session import dispose_cached_engines
from app.services.multiplayer_service import MultiplayerHub


def create_app(settings_override: Settings | None = None) -> FastAPI:
    """Creates and configures the FastAPI application instance."""
    settings = settings_override or get_settings()
    logger = configure_logging(debug=settings.app_debug)

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        logger.info("Starting %s API (%s)", settings.app_name, settings.app_env)
        yield
        await app_instance.state.multiplayer_hub.shutdown()
        dispose_cached_engines()
        logger.info("Shutting down %s API", settings.app_name)

    app = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.app_version,
        debug=settings.app_debug,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.state.multiplayer_hub = MultiplayerHub()
    app.state.rate_limiter = SlidingWindowRateLimiter(max_requests=180, window_seconds=60)
    app.include_router(api_v1_router, prefix=settings.api_v1_prefix)

    return app


app = create_app()
