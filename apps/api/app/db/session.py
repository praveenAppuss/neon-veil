from __future__ import annotations

from collections.abc import Generator
from dataclasses import dataclass
from functools import lru_cache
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
    backend = url.get_backend_name()
    connect_args: dict[str, object] = {}
    engine_kwargs: dict[str, object] = {"pool_pre_ping": True}

    if backend.startswith("postgresql"):
        connect_args["connect_timeout"] = 2
        engine_kwargs["pool_size"] = 5
        engine_kwargs["max_overflow"] = 10
        engine_kwargs["pool_recycle"] = 1800

    return create_engine(
        database_url,
        connect_args=connect_args,
        **engine_kwargs,
    )


_ENGINE_CACHE: dict[str, Engine] = {}


def get_cached_engine(database_url: str) -> Engine:
    """Returns a process-reused SQLAlchemy Engine per database URL to avoid per-request pools."""
    engine = _ENGINE_CACHE.get(database_url)
    if engine is None:
        engine = build_engine(database_url)
        _ENGINE_CACHE[database_url] = engine
    return engine


@lru_cache(maxsize=4)
def _get_cached_sessionmaker(database_url: str) -> sessionmaker[Session]:
    engine = get_cached_engine(database_url)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def dispose_cached_engines() -> None:
    """Disposes cached SQLAlchemy connection pools cleanly during server shutdown."""
    _get_cached_sessionmaker.cache_clear()
    for engine in _ENGINE_CACHE.values():
        engine.dispose()
    _ENGINE_CACHE.clear()


def get_session_factory(settings: Settings | None = None) -> sessionmaker[Session] | None:
    cfg = settings or get_settings()
    if not cfg.database_url:
        return None
    return _get_cached_sessionmaker(cfg.database_url)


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
    engine = get_cached_engine(cfg.database_url)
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
