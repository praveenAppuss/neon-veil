from __future__ import annotations

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.config import Settings, get_settings
from app.core.rate_limit import SlidingWindowRateLimiter
from app.main import create_app
from app.models import AchievementDefinition, Base


@pytest.fixture()
def stage13_client(test_settings: Settings) -> Generator[TestClient, None, None]:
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
    app.state._testing_session_factory = TestingSessionLocal

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def _register_agent(client: TestClient, username: str, email: str) -> dict[str, str]:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email,
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 201
    return {"Authorization": f"Bearer {reg.json()['access_token']}"}


def test_achievements_authorization_progress_unlocks_and_duplicate_reward_guard(
    stage13_client: TestClient,
) -> None:
    unauth = stage13_client.get("/api/v1/achievements")
    assert unauth.status_code == 401

    headers = _register_agent(stage13_client, "achv_hunter", "achv_hunter@neonveil.local")

    # 1. Initial achievements stored cleanly with synced definitions
    init_res = stage13_client.get("/api/v1/achievements", headers=headers)
    assert init_res.status_code == 200
    init_data = init_res.json()
    assert init_data["totalCount"] == 12
    assert init_data["unlockedCount"] == 0

    with stage13_client.app.state._testing_session_factory() as db:
        defs = db.execute(select(AchievementDefinition)).scalars().all()
        assert len(defs) == 12

    # 2. Cannot claim a locked achievement (prevents client self-awarding)
    locked_claim = stage13_client.post(
        "/api/v1/achievements/claim",
        json={"achievement_id": "boss_slayer"},
        headers=headers,
    )
    assert locked_claim.status_code == 400
    assert locked_claim.json()["error"]["code"] == "ACHIEVEMENT_LOCKED"

    # 3. Complete Mission 01 -> unlocks first_blood & mission_accepted
    m1 = stage13_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "achv-m1-01",
            "xp_earned": 250,
            "enemies_eliminated": 6,
            "next_mission_id": "mission-11-warden-citadel",
        },
        headers=headers,
    )
    assert m1.status_code == 200
    unlocked_ids = {item["id"] for item in m1.json()["newly_unlocked_achievements"]}
    assert {"first_blood", "mission_accepted"}.issubset(unlocked_ids)

    # 4. Defeat THE WARDEN -> unlocks boss_slayer
    warden = stage13_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "achv-warden-01",
            "xp_earned": 450,
            "enemies_eliminated": 2,
            "boss_defeated_id": "the_warden",
            "next_mission_id": None,
        },
        headers=headers,
    )
    assert warden.status_code == 200
    assert any(a["id"] == "boss_slayer" for a in warden.json()["newly_unlocked_achievements"])

    # 5. Claim unlocked rewards once -> grants XP for first_blood (50) + mission_accepted (75)
    #    + boss_slayer (250) + sector_scout (120) + arsenal_collector (120) = 615
    claim1 = stage13_client.post("/api/v1/achievements/claim", json={}, headers=headers)
    assert claim1.status_code == 200
    claim1_data = claim1.json()
    assert claim1_data["xpGranted"] == 615
    assert set(claim1_data["claimedAchievementIds"]) == {
        "first_blood",
        "mission_accepted",
        "boss_slayer",
        "sector_scout",
        "arsenal_collector",
    }

    # 6. Duplicate claim attempt grants 0 XP
    claim2 = stage13_client.post("/api/v1/achievements/claim", json={}, headers=headers)
    assert claim2.status_code == 200
    assert claim2.json()["xpGranted"] == 0
    assert claim2.json()["claimedAchievementIds"] == []

    # 7. Category filter & invalid category validation
    boss_cat = stage13_client.get("/api/v1/achievements?category=boss", headers=headers)
    assert boss_cat.status_code == 200
    assert all(item["category"] == "boss" for item in boss_cat.json()["achievements"])

    bad_cat = stage13_client.get("/api/v1/achievements?category=invalid", headers=headers)
    assert bad_cat.status_code == 400
    assert bad_cat.json()["error"]["code"] == "INVALID_ACHIEVEMENT_CATEGORY"


def test_global_leaderboard_ranking_ties_pagination_security_and_rate_limit(
    stage13_client: TestClient,
) -> None:
    # Empty state before any users register
    empty = stage13_client.get("/api/v1/leaderboard?category=total_xp")
    assert empty.status_code == 200
    assert empty.json()["entries"] == []
    assert empty.json()["totalPlayers"] == 0

    h1 = _register_agent(stage13_client, "alpha_top", "alpha@neonveil.local")
    h2 = _register_agent(stage13_client, "bravo_tie", "bravo@neonveil.local")
    h3 = _register_agent(stage13_client, "charlie_tie", "charlie@neonveil.local")
    h4 = _register_agent(stage13_client, "delta_low", "delta@neonveil.local")

    # alpha_top: 900 XP + Warden defeated
    stage13_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "lb-a1",
            "xp_earned": 400,
            "enemies_eliminated": 5,
            "next_mission_id": "mission-11-warden-citadel",
        },
        headers=h1,
    )
    stage13_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "lb-a2",
            "xp_earned": 500,
            "enemies_eliminated": 2,
            "boss_defeated_id": "the_warden",
            "next_mission_id": None,
        },
        headers=h1,
    )

    # bravo_tie & charlie_tie: identical 400 XP, 1 mission -> tied rank 2
    for idx, hdr in enumerate((h2, h3)):
        stage13_client.post(
            "/api/v1/progression/mission-complete",
            json={
                "mission_id": "mission-01-signal-breach",
                "reward_claim_id": f"lb-tie-{idx}",
                "xp_earned": 400,
                "enemies_eliminated": 3,
                "next_mission_id": None,
            },
            headers=hdr,
        )

    # delta_low: 150 XP
    stage13_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "lb-d1",
            "xp_earned": 150,
            "enemies_eliminated": 1,
            "next_mission_id": None,
        },
        headers=h4,
    )

    # Check page 1 (size 3) authenticated as delta_low (on page 2)
    page1 = stage13_client.get(
        "/api/v1/leaderboard?category=total_xp&page=1&page_size=3",
        headers=h4,
    )
    assert page1.status_code == 200
    p1 = page1.json()
    assert p1["totalPlayers"] == 4
    assert p1["totalPages"] == 2
    assert [e["username"] for e in p1["entries"]] == ["alpha_top", "bravo_tie", "charlie_tie"]
    assert [e["rank"] for e in p1["entries"]] == [1, 2, 2]
    assert p1["currentPlayer"]["username"] == "delta_low"
    assert p1["currentPlayer"]["rank"] == 4
    # Ensure private fields are never exposed
    assert "email" not in str(p1)
    assert "hashed_password" not in str(p1)

    # Check page 2
    page2 = stage13_client.get(
        "/api/v1/leaderboard?category=total_xp&page=2&page_size=3",
        headers=h4,
    )
    assert page2.status_code == 200
    p2 = page2.json()
    assert len(p2["entries"]) == 1
    assert p2["entries"][0]["username"] == "delta_low"
    assert p2["entries"][0]["rank"] == 4
    assert p2["entries"][0]["isCurrentUser"] is True

    # Check bosses_defeated category puts alpha_top #1 cleanly
    boss_lb = stage13_client.get("/api/v1/leaderboard?category=bosses_defeated").json()
    assert boss_lb["entries"][0]["username"] == "alpha_top"
    assert boss_lb["entries"][0]["bossesDefeated"] == 1

    # Check multiplayer_victories category reports truthfully unavailable without inventing scores
    mp_lb = stage13_client.get("/api/v1/leaderboard?category=multiplayer_victories")
    assert mp_lb.status_code == 200
    assert mp_lb.json()["available"] is False
    assert mp_lb.json()["entries"] == []
    assert mp_lb.json()["unavailableReason"]

    # Reject invalid token header on optional auth route
    bad_auth = stage13_client.get(
        "/api/v1/leaderboard",
        headers={"Authorization": "Bearer tampered.token.value"},
    )
    assert bad_auth.status_code == 401

    # Verify sliding-window rate limiter enforcement (429)
    stage13_client.app.state.rate_limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
    assert stage13_client.get("/api/v1/leaderboard").status_code == 200
    assert stage13_client.get("/api/v1/leaderboard").status_code == 200
    limited = stage13_client.get("/api/v1/leaderboard")
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"
