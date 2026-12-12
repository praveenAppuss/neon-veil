from __future__ import annotations

from collections.abc import Generator
from dataclasses import dataclass
import logging

from fastapi import status
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError

logger = logging.getLogger("neon_veil.api.db")


@dataclass(frozen=True)
class DatabaseProbeResult:
    configured_dialect: str
    connected: bool
    status: str
    detail: str | None = None


def build_engine(database_url: str) -> Engine:
    """Builds a SQLAlchemy 2 engine with safe pooling and PostgreSQL timeouts."""
    url = make_url(database_url)
    connect_args: dict[str, object] = {}
    if url.get_backend_name().startswith("postgresql"):
        connect_args["connect_timeout"] = 2

    return create_engine(
        database_url,
        pool_pre_ping=True,
        connect_args=connect_args,
    )


def get_session_factory(settings: Settings | None = None) -> sessionmaker[Session] | None:
    cfg = settings or get_settings()
    if not cfg.database_url:
        return None
    engine = build_engine(cfg.database_url)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a SQLAlchemy Session when DB is configured."""
    factory = get_session_factory()
    if factory is None:
        raise AppError(
            message="Database is not configured. Set DATABASE_URL to enable persistence.",
            code="DATABASE_UNAVAILABLE",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
    db = factory()
    try:
        yield db
    except SQLAlchemyError as exc:
        db.rollback()
        logger.warning("Database operation failed: %s", exc.__class__.__name__)
        raise AppError(
            message="Database persistence is temporarily unavailable.",
            code="DATABASE_UNAVAILABLE",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        ) from exc
    finally:
        db.close()


def probe_database_health(settings: Settings | None = None) -> DatabaseProbeResult:
    """
    Probes the configured database connection safely.
    Never claims connectivity when the database is unconfigured or unreachable.
    """
    cfg = settings or get_settings()
    if not cfg.database_url:
        return DatabaseProbeResult(
            configured_dialect="postgresql",
            connected=False,
            status="unavailable",
            detail="DATABASE_URL is not configured.",
        )

    dialect = make_url(cfg.database_url).get_backend_name()
    engine = build_engine(cfg.database_url)
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return DatabaseProbeResult(
            configured_dialect=dialect,
            connected=True,
            status="connected",
            detail=None,
        )
    except SQLAlchemyError as exc:
        logger.warning("Database connectivity probe failed (%s): %s", dialect, exc.__class__.__name__)
        return DatabaseProbeResult(
            configured_dialect=dialect,
            connected=False,
            status="unavailable",
            detail=f"Database unreachable ({exc.__class__.__name__}).",
        )
    finally:
        engine.dispose()
