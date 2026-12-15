from __future__ import annotations

from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, inspect
from starlette.websockets import WebSocketDisconnect

from app.core.config import Settings, get_settings, normalize_database_url
from app.main import create_app


def test_normalize_database_url_for_managed_postgres_providers() -> None:
    assert (
        normalize_database_url("postgres://u:p@ep-neon.aws.neon.tech/neondb?sslmode=require")
        == "postgresql+psycopg://u:p@ep-neon.aws.neon.tech/neondb?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql://u:p@render-pg/db")
        == "postgresql+psycopg://u:p@render-pg/db"
    )
    assert (
        normalize_database_url("postgresql+psycopg://u:p@localhost/db")
        == "postgresql+psycopg://u:p@localhost/db"
    )


def test_production_security_enforces_strong_secret_cors_and_disables_debug() -> None:
    with pytest.raises(ValueError, match="32"):
        Settings(app_env="production", jwt_secret_key="too-short")

    with pytest.raises(ValueError, match="placeholder"):
        Settings(
            app_env="production",
            jwt_secret_key="REPLACE_WITH_MIN_32_BYTE_RANDOM_SECRET",
        )

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        Settings(
            app_env="production",
            jwt_secret_key="prod-secret-key-at-least-thirty-two-bytes-long",
            cors_origins_raw="*",
        )

    valid_prod = Settings(
        app_env="production",
        app_debug=True,
        jwt_secret_key="prod-secret-key-at-least-thirty-two-bytes-long",
        cors_origins_raw="https://neon-veil.vercel.app",
    )
    assert valid_prod.app_debug is False
    assert valid_prod.cors_origins == ["https://neon-veil.vercel.app"]


def test_alembic_migrations_upgrade_head_cleanly(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    db_file = tmp_path / "alembic_verify.db"
    db_url = f"sqlite+pysqlite:///{db_file.as_posix()}"

    api_root = Path(__file__).resolve().parents[1]
    alembic_cfg = Config(str(api_root / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(api_root / "alembic"))

    monkeypatch.setenv("DATABASE_URL", db_url)
    get_settings.cache_clear()
    try:
        command.upgrade(alembic_cfg, "head")
    finally:
        get_settings.cache_clear()

    engine = create_engine(db_url)
    try:
        table_names = set(inspect(engine).get_table_names())
    finally:
        engine.dispose()

    expected_tables = {
        "alembic_version",
        "users",
        "player_progressions",
        "achievement_definitions",
        "player_achievements",
        "security_events",
        "moderation_action_logs",
        "match_audit_records",
        "ranked_seasons",
        "player_competitive_profiles",
        "ranked_match_results",
    }
    assert expected_tables.issubset(table_names)


def test_production_websocket_origin_validation_and_startup_readiness() -> None:
    prod_settings = Settings(
        app_env="production",
        jwt_secret_key="prod-secret-key-at-least-thirty-two-bytes-long",
        cors_origins_raw="https://neon-veil.vercel.app",
    )
    app = create_app(settings_override=prod_settings)
    app.dependency_overrides[get_settings] = lambda: prod_settings

    with TestClient(app) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        assert health.json()["environment"] == "production"

        # Untrusted cross-origin WebSocket upgrade rejected in production
        with pytest.raises(WebSocketDisconnect) as exc_info:
            with client.websocket_connect(
                "/api/v1/multiplayer/ws?callsign=EvilOrigin",
                headers={"origin": "https://attacker.example.com"},
            ) as ws_bad:
                ws_bad.receive_json()
        assert exc_info.value.code == 4403

        # Trusted frontend origin permitted cleanly
        with client.websocket_connect(
            "/api/v1/multiplayer/ws?callsign=TrustedAgent",
            headers={"origin": "https://neon-veil.vercel.app"},
        ) as ws_ok:
            msg = ws_ok.receive_json()
            assert msg["type"] == "connected"
