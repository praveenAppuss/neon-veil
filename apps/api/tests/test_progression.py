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


def test_weapon_inventory_equip_unlock_and_upgrade_validation(
    progression_client: TestClient,
) -> None:
    reg = progression_client.post(
        "/api/v1/auth/register",
        json={
            "username": "nyx_mercer",
            "email": "nyx@neonveil.local",
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Starter inventory & credits
    initial = progression_client.get("/api/v1/progression", headers=headers)
    assert initial.status_code == 200
    init_data = initial.json()
    assert init_data["weapon_credits"] == 100
    assert init_data["owned_weapon_ids"] == ["pistol", "assault_rifle", "energy_weapon"]
    assert init_data["equipped_loadout"] == ["pistol", "assault_rifle", "energy_weapon"]
    assert len(init_data["weapon_unlock_history"]) == 3

    # 2. Cannot equip or upgrade locked weapon
    locked_equip = progression_client.post(
        "/api/v1/progression/weapons/equip",
        json={"weapon_id": "shotgun_breacher", "slot_index": 1},
        headers=headers,
    )
    assert locked_equip.status_code == 400
    assert locked_equip.json()["error"]["code"] == "WEAPON_NOT_OWNED"

    # 3. Rank 4+ prerequisite check at level 1
    # Purchase 3 ranks of damage on pistol (costs: 35 + 60 + 85 = 180; start 100 -> complete mission first)
    mission_done = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-blackout-relay",
            "reward_claim_id": "nyx-claim-01",
            "xp_earned": 550,  # level 3 + >= 520 XP -> unlocks smg_vector, shotgun_breacher, sniper_rail
            "enemies_eliminated": 12,  # +90 + 180 = +270 credits (total 370)
            "next_mission_id": "mission-02-signal-purge",
        },
        headers=headers,
    )
    assert mission_done.status_code == 200
    m_data = mission_done.json()
    assert m_data["weapon_credits"] == 370
    assert "smg_vector" in m_data["owned_weapon_ids"]
    assert "shotgun_breacher" in m_data["owned_weapon_ids"]
    assert "sniper_rail" in m_data["owned_weapon_ids"]

    # 4. Equip unlocked sniper_rail into slot 3 and unequip slot 1
    equipped = progression_client.post(
        "/api/v1/progression/weapons/equip",
        json={"weapon_id": "sniper_rail", "slot_index": 2},
        headers=headers,
    )
    assert equipped.status_code == 200
    assert equipped.json()["equipped_loadout"][2] == "sniper_rail"

    unequipped = progression_client.post(
        "/api/v1/progression/weapons/equip",
        json={"weapon_id": None, "slot_index": 0},
        headers=headers,
    )
    assert unequipped.status_code == 200
    assert unequipped.json()["equipped_loadout"] == [None, "assault_rifle", "sniper_rail"]

    # Cannot unequip the last remaining weapon
    progression_client.post(
        "/api/v1/progression/weapons/equip",
        json={"weapon_id": None, "slot_index": 1},
        headers=headers,
    )
    last_guard = progression_client.post(
        "/api/v1/progression/weapons/equip",
        json={"weapon_id": None, "slot_index": 2},
        headers=headers,
    )
    assert last_guard.status_code == 400
    assert last_guard.json()["error"]["code"] == "LAST_EQUIPPED_WEAPON"

    # 5. Purchase weapon upgrade and verify duplicate transaction_id protection
    up_ok = progression_client.post(
        "/api/v1/progression/weapons/upgrades",
        json={"weapon_id": "sniper_rail", "stat_id": "damage", "transaction_id": "tx-up-001"},
        headers=headers,
    )
    assert up_ok.status_code == 200
    assert up_ok.json()["weapon_upgrades"]["sniper_rail"]["damage"] == 1
    assert up_ok.json()["weapon_credits"] == 335

    up_dup = progression_client.post(
        "/api/v1/progression/weapons/upgrades",
        json={"weapon_id": "sniper_rail", "stat_id": "damage", "transaction_id": "tx-up-001"},
        headers=headers,
    )
    assert up_dup.status_code == 200
    assert up_dup.json()["weapon_upgrades"]["sniper_rail"]["damage"] == 1
    assert up_dup.json()["weapon_credits"] == 335

    # 6. Persist check after fresh login
    login = progression_client.post(
        "/api/v1/auth/login",
        json={"username": "nyx_mercer", "password": "StrongCyberPassword9!"},
    )
    assert login.status_code == 200
    restored = progression_client.get(
        "/api/v1/progression",
        headers={"Authorization": f"Bearer {login.json()['access_token']}"},
    )
    assert restored.status_code == 200
    assert restored.json()["equipped_loadout"] == [None, None, "sniper_rail"]
    assert restored.json()["weapon_upgrades"]["sniper_rail"]["damage"] == 1
    assert restored.json()["weapon_credits"] == 335


def test_world_environment_unlocks_validation_and_mission_replay(
    progression_client: TestClient,
) -> None:
    reg = progression_client.post(
        "/api/v1/auth/register",
        json={
            "username": "vanguard_zero",
            "email": "vanguard@neonveil.local",
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Starter world state
    initial = progression_client.get("/api/v1/progression", headers=headers)
    assert initial.status_code == 200
    init_data = initial.json()
    assert init_data["current_environment_id"] == "neon_city"
    assert init_data["unlocked_environment_ids"] == ["neon_city"]
    assert init_data["unlocked_mission_ids"] == ["mission-01-signal-breach"]

    # 2. Selecting locked environment or completing locked mission fails validation
    locked_select = progression_client.post(
        "/api/v1/progression/world/select",
        json={"environment_id": "underground_sector", "mission_id": "mission-03-sublevel-tap"},
        headers=headers,
    )
    assert locked_select.status_code == 400
    assert locked_select.json()["error"]["code"] == "ENVIRONMENT_LOCKED"

    locked_complete = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-05-foundry-override",
            "reward_claim_id": "locked-claim-01",
            "xp_earned": 500,
            "enemies_eliminated": 7,
            "next_mission_id": "mission-07-lab-extraction",
        },
        headers=headers,
    )
    assert locked_complete.status_code == 400
    assert locked_complete.json()["error"]["code"] == "MISSION_LOCKED"

    # 3. Complete Mission 01 -> unlocks Mission 02, Underground Sector, and Missions 03 & 04
    m1_done = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "world-claim-01",
            "xp_earned": 320,
            "enemies_eliminated": 6,
            "next_mission_id": "mission-02-veil-lockdown",
        },
        headers=headers,
    )
    assert m1_done.status_code == 200
    m1_data = m1_done.json()
    assert "underground_sector" in m1_data["unlocked_environment_ids"]
    assert "mission-02-veil-lockdown" in m1_data["unlocked_mission_ids"]
    assert "mission-03-sublevel-tap" in m1_data["unlocked_mission_ids"]
    assert "mission-04-coolant-purge" in m1_data["unlocked_mission_ids"]
    assert m1_data["mission_results"]["mission-01-signal-breach"]["completions"] == 1
    assert m1_data["mission_results"]["mission-01-signal-breach"]["best_xp"] == 320

    # 4. Select optional side mission in Underground Sector & verify mismatch rejection
    mismatch = progression_client.post(
        "/api/v1/progression/world/select",
        json={"environment_id": "neon_city", "mission_id": "mission-04-coolant-purge"},
        headers=headers,
    )
    assert mismatch.status_code == 400
    assert mismatch.json()["error"]["code"] == "MISSION_ENVIRONMENT_MISMATCH"

    selected = progression_client.post(
        "/api/v1/progression/world/select",
        json={"environment_id": "underground_sector", "mission_id": "mission-04-coolant-purge"},
        headers=headers,
    )
    assert selected.status_code == 200
    assert selected.json()["current_environment_id"] == "underground_sector"
    assert selected.json()["current_mission_id"] == "mission-04-coolant-purge"

    # 5. Replay Mission 01 with higher score and verify replay metrics update
    replay = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "world-claim-replay-01",
            "xp_earned": 480,
            "enemies_eliminated": 9,
            "next_mission_id": "mission-02-veil-lockdown",
        },
        headers=headers,
    )
    assert replay.status_code == 200
    res_m1 = replay.json()["mission_results"]["mission-01-signal-breach"]
    assert res_m1["completions"] == 2
    assert res_m1["best_xp"] == 480
    assert res_m1["best_eliminations"] == 9


def test_boss_mission_unlocks_and_defeat_persistence(progression_client: TestClient) -> None:
    reg = progression_client.post(
        "/api/v1/auth/register",
        json={
            "username": "warden_slayer",
            "email": "slayer@neonveil.local",
            "password": "StrongCyberPassword9!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Initially THE WARDEN boss raid is locked until Mission 01 or Level 2
    locked_boss = progression_client.post(
        "/api/v1/progression/world/select",
        json={"environment_id": "neon_city", "mission_id": "mission-11-warden-citadel"},
        headers=headers,
    )
    assert locked_boss.status_code == 400
    assert locked_boss.json()["error"]["code"] == "MISSION_LOCKED"

    # 2. Complete Mission 01 to unlock mission-11-warden-citadel
    unlock_step = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "boss-test-unlock-01",
            "xp_earned": 250,
            "enemies_eliminated": 5,
            "next_mission_id": "mission-11-warden-citadel",
        },
        headers=headers,
    )
    assert unlock_step.status_code == 200
    unlock_data = unlock_step.json()
    assert "mission-11-warden-citadel" in unlock_data["unlocked_mission_ids"]
    credits_before_boss = unlock_data["weapon_credits"]

    # 3. Reject mismatched boss claim (e.g., claiming phantom_zero from Warden raid)
    mismatch = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "boss-test-bad-boss",
            "xp_earned": 450,
            "enemies_eliminated": 1,
            "boss_defeated_id": "phantom_zero",
            "next_mission_id": None,
        },
        headers=headers,
    )
    assert mismatch.status_code == 400
    assert mismatch.json()["error"]["code"] == "BOSS_MISSION_MISMATCH"

    # 4. Defeat THE WARDEN: awards first-clear +180 credits bonus and records boss defeat
    warden_win = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "boss-test-warden-win-01",
            "xp_earned": 450,
            "enemies_eliminated": 2,
            "boss_defeated_id": "the_warden",
            "next_mission_id": None,
        },
        headers=headers,
    )
    assert warden_win.status_code == 200
    win_data = warden_win.json()
    assert win_data["defeated_boss_ids"] == ["the_warden"]
    assert win_data["weapon_credits"] == credits_before_boss + 90 + 30 + 180

    # 5. Replaying THE WARDEN raid does not grant duplicate first-clear boss credits
    credits_after_first = win_data["weapon_credits"]
    warden_replay = progression_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "boss-test-warden-win-02",
            "xp_earned": 450,
            "enemies_eliminated": 2,
            "boss_defeated_id": "the_warden",
            "next_mission_id": None,
        },
        headers=headers,
    )
    assert warden_replay.status_code == 200
    replay_data = warden_replay.json()
    assert replay_data["defeated_boss_ids"] == ["the_warden"]
    assert replay_data["weapon_credits"] == credits_after_first + 90 + 30
