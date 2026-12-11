from __future__ import annotations

from fastapi import Depends
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.security import get_bearer_token_claims
from app.main import create_app


def test_health_endpoint_reports_ok_and_unconfigured_db(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "ok"
    assert data["service"] == "neon-veil-api"
    assert data["environment"] == "test"
    assert data["database"]["configured_dialect"] == "postgresql"
    assert data["database"]["connected"] is False
    assert data["database"]["status"] == "unavailable"


def test_health_endpoint_never_falsely_claims_postgres_connection() -> None:
    unreachable_settings = Settings(
        app_env="test",
        app_debug=False,
        database_url="postgresql+psycopg://invalid:invalid@127.0.0.1:59999/nonexistent",
    )
    app = create_app(settings_override=unreachable_settings)
    app.dependency_overrides[get_settings] = lambda: unreachable_settings

    with TestClient(app) as local_client:
        response = local_client.get("/api/v1/health")

    assert response.status_code == 200
    db = response.json()["database"]
    assert db["configured_dialect"] == "postgresql"
    assert db["connected"] is False
    assert db["status"] == "unavailable"


def test_centralized_exception_handler_and_bearer_dependency(test_settings: Settings) -> None:
    app = create_app(settings_override=test_settings)
    app.dependency_overrides[get_settings] = lambda: test_settings

    @app.get("/api/v1/_test-protected")
    def protected_probe(claims: dict = Depends(get_bearer_token_claims)) -> dict:
        return {"sub": claims["sub"]}

    @app.get("/api/v1/_test-app-error")
    def error_probe() -> None:
        raise AppError(message="Simulated domain error", code="SIMULATED_FAULT", status_code=409)

    with TestClient(app) as local_client:
        unauth = local_client.get("/api/v1/_test-protected")
        assert unauth.status_code == 401
        assert unauth.json()["error"]["code"] == "UNAUTHORIZED"

        err = local_client.get("/api/v1/_test-app-error")
        assert err.status_code == 409
        assert err.json() == {
            "error": {"code": "SIMULATED_FAULT", "message": "Simulated domain error"}
        }
