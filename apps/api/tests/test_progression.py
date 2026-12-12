from __future__ import annotations

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.config import Settings, get_settings
from app.main import create_app
from app.models import Base


@pytest.fixture()
def progression_client(test_settings: Settings) -> Generator[TestClient, None, None]:
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app = create_app(settings_override=test_settings)
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_progression_get_and_mission_completion_persists(progression_client: TestClient) -> None:
    initial = progression_client.get("/api/v1/progression")
    assert initial.status_code == 200
    assert initial.json() == {
        "total_xp": 0,
        "level": 1,
        "completed_mission_ids": [],
        "current_mission_id": "mission-01-signal-breach",
        "missions_completed_count": 0,
        "total_eliminations": 0,
    }

    completed = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "xp_earned": 650,
            "enemies_eliminated": 6,
            "next_mission_id": "mission-02-veil-lockdown",
        },
    )
    assert completed.status_code == 200
    body = completed.json()
    assert body["total_xp"] == 650
    assert body["level"] == 3
    assert body["completed_mission_ids"] == ["mission-01-signal-breach"]
    assert body["current_mission_id"] == "mission-02-veil-lockdown"
    assert body["missions_completed_count"] == 1
    assert body["total_eliminations"] == 6

    reloaded = progression_client.get("/api/v1/progression")
    assert reloaded.status_code == 200
    assert reloaded.json()["total_xp"] == 650
    assert reloaded.json()["current_mission_id"] == "mission-02-veil-lockdown"


def test_progression_returns_503_when_database_is_unconfigured(client: TestClient) -> None:
    response = client.get("/api/v1/progression")
    assert response.status_code == 503
    assert response.json()["error"]["code"] == "DATABASE_UNAVAILABLE"
