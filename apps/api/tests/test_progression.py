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


def test_progression_requires_authentication(progression_client: TestClient) -> None:
    resp = progression_client.get("/api/v1/progression")
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "UNAUTHORIZED"


def test_authenticated_progression_dedup_and_skill_upgrade_validation(
    progression_client: TestClient,
) -> None:
    # 1. Register player account
    reg = progression_client.post(
        "/api/v1/auth/register",
        json={
            "username": "kaelen_voss",
            "email": "kaelen@neonveil.local",
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = progression_client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["username"] == "kaelen_voss"

    # 2. Initial progression
    initial = progression_client.get("/api/v1/progression", headers=headers)
    assert initial.status_code == 200
    assert initial.json()["level"] == 1
    assert initial.json()["upgrade_points"] == 0
    assert initial.json()["attributes"]["max_health"] == 100

    # 3. Complete mission (650 XP -> Level 3 = +2 upgrade points)
    mission_payload = {
        "mission_id": "mission-01-signal-breach",
        "reward_claim_id": "claim-001",
        "xp_earned": 650,
        "enemies_eliminated": 6,
        "next_mission_id": "mission-02-veil-lockdown",
    }
    completed = progression_client.post(
        "/api/v1/progression/mission-complete",
        json=mission_payload,
        headers=headers,
    )
    assert completed.status_code == 200
    data = completed.json()
    assert data["total_xp"] == 650
    assert data["level"] == 3
    assert data["upgrade_points"] == 2
    assert data["current_level_xp"] == 130  # 650 - 200 (L1) - 320 (L2)
    assert data["xp_for_next_level"] == 440

    # 4. Duplicate reward_claim_id must NOT award duplicate XP
    duplicate = progression_client.post(
        "/api/v1/progression/mission-complete",
        json=mission_payload,
        headers=headers,
    )
    assert duplicate.status_code == 200
    assert duplicate.json()["total_xp"] == 650
    assert duplicate.json()["missions_completed_count"] == 1

    # 5. Purchase Health Boost & Combat Damage upgrades
    up1 = progression_client.post(
        "/api/v1/progression/upgrades",
        json={"skill_id": "health_boost"},
        headers=headers,
    )
    assert up1.status_code == 200
    assert up1.json()["skill_levels"]["health_boost"] == 1
    assert up1.json()["attributes"]["max_health"] == 120
    assert up1.json()["upgrade_points"] == 1

    up2 = progression_client.post(
        "/api/v1/progression/upgrades",
        json={"skill_id": "combat_damage"},
        headers=headers,
    )
    assert up2.status_code == 200
    assert up2.json()["skill_levels"]["combat_damage"] == 1
    assert up2.json()["attributes"]["damage_multiplier"] == 1.1
    assert up2.json()["upgrade_points"] == 0

    # 6. Insufficient points & invalid skill validation
    no_points = progression_client.post(
        "/api/v1/progression/upgrades",
        json={"skill_id": "tactical_speed"},
        headers=headers,
    )
    assert no_points.status_code == 400
    assert no_points.json()["error"]["code"] == "INSUFFICIENT_UPGRADE_POINTS"

    bad_skill = progression_client.post(
        "/api/v1/progression/upgrades",
        json={"skill_id": "nonexistent_skill"},
        headers=headers,
    )
    assert bad_skill.status_code == 400
    assert bad_skill.json()["error"]["code"] == "INVALID_SKILL_ID"

    # 7. Max skill limit validation (grant XP to reach high level and max out health_boost)
    big_xp = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-02-veil-lockdown",
            "reward_claim_id": "claim-002",
            "xp_earned": 5000,
            "enemies_eliminated": 10,
            "next_mission_id": None,
        },
        headers=headers,
    )
    assert big_xp.status_code == 200

    for _ in range(4):
        res = progression_client.post(
            "/api/v1/progression/upgrades",
            json={"skill_id": "health_boost"},
            headers=headers,
        )
        assert res.status_code == 200

    over_max = progression_client.post(
        "/api/v1/progression/upgrades",
        json={"skill_id": "health_boost"},
        headers=headers,
    )
    assert over_max.status_code == 400
    assert over_max.json()["error"]["code"] == "MAX_SKILL_LEVEL_REACHED"

    # 8. Login restores persisted progression
    login = progression_client.post(
        "/api/v1/auth/login",
        json={"username": "kaelen_voss", "password": "StrongCyberPassword9!"},
    )
    assert login.status_code == 200
    fresh_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    restored = progression_client.get("/api/v1/progression", headers=fresh_headers)
    assert restored.status_code == 200
    assert restored.json()["skill_levels"]["health_boost"] == 5
    assert restored.json()["attributes"]["max_health"] == 200


def test_progression_returns_503_when_database_is_unconfigured(client: TestClient) -> None:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "username": "offline_runner",
            "email": "offline@neonveil.local",
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 503
    assert reg.json()["error"]["code"] == "DATABASE_UNAVAILABLE"
