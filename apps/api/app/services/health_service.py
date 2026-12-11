from __future__ import annotations

from datetime import datetime, timezone

from app.core.config import Settings
from app.db.session import probe_database_health
from app.schemas.health import DatabaseHealthResponse, HealthResponse


def get_health_status(settings: Settings) -> HealthResponse:
    """Builds the service and database health report."""
    db_probe = probe_database_health(settings)
    db_status = "connected" if db_probe.connected else "unavailable"

    return HealthResponse(
        status="ok",
        service="neon-veil-api",
        version=settings.app_version,
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc).isoformat(),
        database=DatabaseHealthResponse(
            configured_dialect=db_probe.configured_dialect,
            connected=db_probe.connected,
            status=db_status,
            detail=db_probe.detail,
        ),
    )
