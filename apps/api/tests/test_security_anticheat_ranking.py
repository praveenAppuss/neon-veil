from __future__ import annotations

from collections.abc import Generator
import time
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.websockets import WebSocketDisconnect

from app.api.deps import get_db
from app.core.config import Settings, get_settings
from app.core.rate_limit import SlidingWindowRateLimiter
from app.main import create_app
from app.models import Base, SecurityEvent, User
from app.services.anti_cheat_service import record_security_event
from app.services.ranking_service import calculate_competitive_rating_delta, compute_rank_tier


def _recv_until(ws: Any, target_type: str, max_messages: int = 16) -> dict[str, Any]:
    for _ in range(max_messages):
        msg = ws.receive_json()
        if msg.get("type") == target_type:
            return msg
    raise AssertionError(f"Did not receive '{target_type}' within {max_messages} frames.")


@pytest.fixture()
def stage16_client(test_settings: Settings) -> Generator[TestClient, None, None]:
    sec_settings = test_settings.model_copy(
        update={"jwt_secret_key": "stage16-security-ranking-test-secret-32chars"}
    )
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

    app = create_app(settings_override=sec_settings)
    app.dependency_overrides[get_settings] = lambda: sec_settings
    app.dependency_overrides[get_db] = override_get_db
    app.state._testing_session_factory = TestingSessionLocal

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def _register_agent(
    client: TestClient,
    username: str,
    email: str,
    extra_payload: dict[str, Any] | None = None,
) -> tuple[str, int]:
    body: dict[str, Any] = {
        "username": username,
        "email": email,
        "password": "StrongCyberPassword9!",
    }
    if extra_payload:
        body.update(extra_payload)
    res = client.post("/api/v1/auth/register", json=body)
    assert res.status_code == 201
    data = res.json()
    return str(data["access_token"]), int(data["user"]["id"])


def test_authoritative_movement_combat_forged_mission_and_duplicate_audits(
    stage16_client: TestClient,
) -> None:
    tok1, uid1 = _register_agent(stage16_client, "sentinel_one", "sentinel1@neonveil.local")
    tok2, _ = _register_agent(stage16_client, "sentinel_two", "sentinel2@neonveil.local")
    h1 = {"Authorization": f"Bearer {tok1}"}

    # 1. HTTP security headers applied cleanly
    health = stage16_client.get("/api/v1/health")
    assert health.headers["x-content-type-options"] == "nosniff"
    assert health.headers["x-frame-options"] == "DENY"

    # 2. Forged mission XP & mismatched boss completion rejected + recorded in SecurityEvent
    forged_xp = stage16_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "forged-xp-1",
            "xp_earned": 25000,
            "enemies_eliminated": 10,
        },
        headers=h1,
    )
    assert forged_xp.status_code == 400
    assert forged_xp.json()["error"]["code"] == "ABNORMAL_MISSION_REWARDS"

    # Normal mission passes, duplicate logs audit safely without double XP
    valid_req = {
        "mission_id": "mission-01-signal-breach",
        "reward_claim_id": "valid-solo-1",
        "xp_earned": 320,
        "enemies_eliminated": 6,
        "next_mission_id": "mission-11-warden-citadel",
    }
    ok_res = stage16_client.post("/api/v1/progression/mission-complete", json=valid_req, headers=h1)
    assert ok_res.status_code == 200
    dup_res = stage16_client.post("/api/v1/progression/mission-complete", json=valid_req, headers=h1)
    assert dup_res.status_code == 200
    assert dup_res.json()["total_xp"] == 320

    # Forged boss mismatch rejected + logged
    forged_boss = stage16_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-11-warden-citadel",
            "reward_claim_id": "forged-boss-1",
            "xp_earned": 450,
            "enemies_eliminated": 2,
            "boss_defeated_id": "phantom_zero",
        },
        headers=h1,
    )
    assert forged_boss.status_code == 400
    assert forged_boss.json()["error"]["code"] == "BOSS_MISSION_MISMATCH"

    # 3. WebSocket authoritative movement teleportation, unknown weapon, abnormal damage rejection
    tok3, _ = _register_agent(stage16_client, "sentinel_three", "sentinel3@neonveil.local")
    with (
        stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok3}") as ws1,
        stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok2}") as ws2,
    ):
        _recv_until(ws1, "connected")
        _recv_until(ws2, "connected")

        ws1.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Audit Squad",
                    "environmentId": "neon_city",
                    "missionId": "mission-01-signal-breach",
                    "capacity": 2,
                },
            }
        )
        room_id = _recv_until(ws1, "room_joined")["payload"]["room"]["roomId"]
        ws2.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        _recv_until(ws2, "room_joined")
        ws1.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        ws2.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        _recv_until(ws1, "room_updated")
        _recv_until(ws2, "room_updated")
        ws1.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        _recv_until(ws1, "session_started")
        _recv_until(ws1, "coop_state_sync")

        # Valid initial movement establishes baseline
        ws1.send_json(
            {
                "type": "player_sync",
                "payload": {
                    "roomId": room_id,
                    "x": 300,
                    "y": 800,
                    "vx": 150,
                    "vy": 0,
                    "angleRad": 0,
                    "animState": "moving",
                    "hp": 100,
                    "maxHp": 100,
                },
            }
        )
        _recv_until(ws2, "player_state_updated")

        # Impossible teleport across map rejected immediately
        ws1.send_json(
            {
                "type": "player_sync",
                "payload": {
                    "roomId": room_id,
                    "x": 2700,
                    "y": 1700,
                    "vx": 100,
                    "vy": 0,
                    "angleRad": 0,
                    "animState": "moving",
                },
            }
        )
        tp_err = _recv_until(ws1, "error")
        assert tp_err["payload"]["code"] == "IMPOSSIBLE_MOVEMENT_SPEED"

        # Unknown weapon rejected immediately
        ws1.send_json(
            {
                "type": "coop_attack",
                "payload": {
                    "roomId": room_id,
                    "targetId": "coop-e1",
                    "weaponId": "hacked_god_cannon",
                    "rawDamage": 5000,
                },
            }
        )
        wep_err = _recv_until(ws1, "error")
        assert wep_err["payload"]["code"] == "INVALID_WEAPON_USAGE"

        # Repeated abnormal damage spikes rejected on 3rd strike across live targets
        for strike, tid in enumerate(("coop-e1", "coop-e1", "coop-e2")):
            time.sleep(0.07)
            ws1.send_json(
                {
                    "type": "coop_attack",
                    "payload": {
                        "roomId": room_id,
                        "targetId": tid,
                        "weaponId": "pistol",
                        "rawDamage": 9999,
                    },
                }
            )
            if strike < 2:
                _recv_until(ws1, "coop_enemy_updated")
            else:
                dmg_err = _recv_until(ws1, "error")
                assert dmg_err["payload"]["code"] == "ABNORMAL_DAMAGE_REJECTED"

    with stage16_client.app.state._testing_session_factory() as db:
        events = (
            db.execute(select(SecurityEvent).where(SecurityEvent.user_id == uid1)).scalars().all()
        )
        etypes = {ev.event_type for ev in events}
        assert "FORGED_MISSION_COMPLETION" in etypes
        assert "DUPLICATE_REWARD_REQUEST" in etypes


def test_anticheat_progressive_cooldown_ws_flood_and_rate_limiting(
    stage16_client: TestClient,
) -> None:
    tok, uid = _register_agent(stage16_client, "flood_tester", "flood@neonveil.local")
    headers = {"Authorization": f"Bearer {tok}"}

    # Single suspicious event must NOT permanently ban or auto-restrict
    with stage16_client.app.state._testing_session_factory() as db:
        ev1 = record_security_event(
            db,
            profile_key=f"user:{uid}",
            event_type="INVALID_WEAPON_USAGE",
            details={"weaponId": "fake_gun"},
        )
        assert ev1.action_taken == "logged"
        user = db.get(User, uid)
        assert user is not None
        assert user.is_active is True
        assert user.restricted_until is None

        # Accumulating >= 100 suspicion points triggers a temporary cooldown (not permanent ban)
        record_security_event(db, profile_key=f"user:{uid}", event_type="FORGED_MISSION_COMPLETION")
        ev3 = record_security_event(db, profile_key=f"user:{uid}", event_type="ABNORMAL_DAMAGE_VALUE")
        assert ev3.action_taken == "temp_restricted"
        db.refresh(user)
        assert user.is_active is True
        assert user.restricted_until is not None

    # Restricted player blocked from solo mission reward claims & WebSocket login
    blocked = stage16_client.post(
        "/api/v1/progression/mission-complete",
        json={
            "mission_id": "mission-01-signal-breach",
            "reward_claim_id": "blocked-1",
            "xp_earned": 200,
            "enemies_eliminated": 3,
        },
        headers=headers,
    )
    assert blocked.status_code == 403
    assert blocked.json()["error"]["code"] == "ACCOUNT_RESTRICTED"

    with pytest.raises(WebSocketDisconnect) as ws_exc:
        with stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok}") as ws:
            ws.receive_json()
    assert ws_exc.value.code == 4403

    # Repeated malformed WS frames from another session trigger SUSPICIOUS_WEBSOCKET_FLOOD (4408)
    tok2, uid2 = _register_agent(stage16_client, "ws_spammer", "wspam@neonveil.local")
    with pytest.raises(WebSocketDisconnect) as flood_exc:
        with stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok2}") as ws_flood:
            _recv_until(ws_flood, "connected")
            for _ in range(11):
                ws_flood.send_json({"type": "unknown_cheat_packet"})
                time.sleep(0.01)
            # Drain until disconnect
            for _ in range(15):
                ws_flood.receive_json()
    assert flood_exc.value.code == 4408

    with stage16_client.app.state._testing_session_factory() as db:
        flood_events = (
            db.execute(
                select(SecurityEvent).where(
                    SecurityEvent.user_id == uid2,
                    SecurityEvent.event_type == "SUSPICIOUS_WEBSOCKET_FLOOD",
                )
            )
            .scalars()
            .all()
        )
        assert len(flood_events) == 1

    # HTTP rate limiter enforcement
    stage16_client.app.state.rate_limiter = SlidingWindowRateLimiter(max_requests=1, window_seconds=60)
    assert stage16_client.get("/api/v1/leaderboard").status_code == 200
    assert stage16_client.get("/api/v1/leaderboard").status_code == 429


def test_deterministic_competitive_ranking_seasons_and_admin_moderation_workflow(
    stage16_client: TestClient,
) -> None:
    # 1. Deterministic Elo calculation verification
    next_win, delta_win = calculate_competitive_rating_delta(
        current_rating=1000,
        outcome="win",
        mission_id="mission-11-warden-citadel",
        damage_dealt=600,
        eliminations=3,
        boss_contributed=True,
    )
    assert delta_win > 15
    assert next_win == 1000 + delta_win
    assert compute_rank_tier(940) == "bronze"
    assert compute_rank_tier(1000) == "silver"
    assert compute_rank_tier(1200) == "gold"
    assert compute_rank_tier(1450) == "platinum"
    assert compute_rank_tier(1700) == "cyber_diamond"
    assert compute_rank_tier(1950) == "apex_signal"

    # 2. Normal player attempting to inject role='admin' via registration gets role='player'
    tok_player, uid_player = _register_agent(
        stage16_client,
        "sneaky_player",
        "sneaky@neonveil.local",
        extra_payload={"role": "admin"},
    )
    p_headers = {"Authorization": f"Bearer {tok_player}"}
    me_res = stage16_client.get("/api/v1/auth/me", headers=p_headers).json()
    assert me_res["role"] == "player"

    # Normal player cannot access admin moderation endpoints (403)
    assert stage16_client.get("/api/v1/admin/security/overview").status_code == 401
    denied = stage16_client.get("/api/v1/admin/security/overview", headers=p_headers)
    assert denied.status_code == 403
    assert denied.json()["error"]["code"] == "ADMIN_REQUIRED"

    # Initially competitive leaderboard reports awaitingMatchIntegration=True cleanly
    empty_lb = stage16_client.get("/api/v1/leaderboard?category=competitive_rating", headers=p_headers)
    assert empty_lb.status_code == 200
    assert empty_lb.json()["awaitingMatchIntegration"] is True
    assert empty_lb.json()["season"]["code"] == "S1-SIGNAL-ZERO"

    # Complete a real server-authoritative co-op match -> claim settles rating & MatchAuditRecord
    tok_ally, _ = _register_agent(stage16_client, "ranked_ally", "ally16@neonveil.local")
    with (
        stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok_player}") as ws1,
        stage16_client.websocket_connect(f"/api/v1/multiplayer/ws?token={tok_ally}") as ws2,
    ):
        _recv_until(ws1, "connected")
        _recv_until(ws2, "connected")
        ws1.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Ranked Co-op",
                    "environmentId": "neon_city",
                    "missionId": "mission-01-signal-breach",
                    "capacity": 2,
                },
            }
        )
        room_id = _recv_until(ws1, "room_joined")["payload"]["room"]["roomId"]
        ws2.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        _recv_until(ws2, "room_joined")
        ws1.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        ws2.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        _recv_until(ws1, "room_updated")
        _recv_until(ws2, "room_updated")
        ws1.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        sess_id = _recv_until(ws1, "session_started")["payload"]["sessionId"]

        for enemy_id in ("coop-e1", "coop-e2", "coop-e3", "coop-e4", "coop-e5"):
            for _ in range(3):
                time.sleep(0.07)
                ws1.send_json(
                    {
                        "type": "coop_attack",
                        "payload": {
                            "roomId": room_id,
                            "targetId": enemy_id,
                            "weaponId": "sniper_rail",
                            "rawDamage": 180,
                        },
                    }
                )
                evt = _recv_until(ws1, "coop_enemy_updated")
                if evt["payload"]["enemy"]["defeated"]:
                    break

        ws2.send_json(
            {
                "type": "coop_objective_action",
                "payload": {"roomId": room_id, "actionType": "activate_point", "targetId": "r-1"},
            }
        )
        _recv_until(ws1, "coop_objective_updated")
        ws2.send_json(
            {
                "type": "coop_objective_action",
                "payload": {"roomId": room_id, "actionType": "activate_point", "targetId": "r-2"},
            }
        )
        _recv_until(ws1, "coop_mission_completed")

    c1 = stage16_client.post(
        "/api/v1/multiplayer/sessions/claim-reward",
        json={"session_id": sess_id},
        headers=p_headers,
    )
    assert c1.status_code == 200
    assert c1.json()["claimed"] is True

    # Verify personal competitive ledger updated cleanly & duplicate claim does not double-rate
    c1_dup = stage16_client.post(
        "/api/v1/multiplayer/sessions/claim-reward",
        json={"session_id": sess_id},
        headers=p_headers,
    )
    assert c1_dup.status_code == 200

    my_comp = stage16_client.get("/api/v1/leaderboard/competitive/me", headers=p_headers).json()
    assert my_comp["wins"] == 1
    assert my_comp["matchesPlayed"] == 1
    assert my_comp["rating"] > 1000
    assert len(my_comp["recentMatches"]) == 1

    ranked_lb = stage16_client.get(
        "/api/v1/leaderboard?category=competitive_rating", headers=p_headers
    ).json()
    assert ranked_lb["awaitingMatchIntegration"] is False
    assert ranked_lb["entries"][0]["username"] == "sneaky_player"
    assert ranked_lb["entries"][0]["wins"] == 1
    assert ranked_lb["entries"][0]["competitiveRating"] == my_comp["rating"]

    # Clients cannot submit arbitrary competitive ratings
    forged_rating = stage16_client.post("/api/v1/leaderboard/rating", json={"rating": 9999}, headers=p_headers)
    assert forged_rating.status_code == 404

    # 3. Promote separate admin user in DB and verify full Moderation & Audit Dashboard workflow
    _, uid_admin = _register_agent(stage16_client, "sys_admin", "admin@neonveil.local")
    with stage16_client.app.state._testing_session_factory() as db:
        adm = db.get(User, uid_admin)
        assert adm is not None
        adm.role = "admin"
        db.add(adm)
        db.commit()

    login_admin = stage16_client.post(
        "/api/v1/auth/login",
        json={"username": "sys_admin", "password": "StrongCyberPassword9!"},
    )
    assert login_admin.status_code == 200
    adm_headers = {"Authorization": f"Bearer {login_admin.json()['access_token']}"}
    assert login_admin.json()["user"]["role"] == "admin"

    # Admin inspects security overview & match audits
    ov = stage16_client.get("/api/v1/admin/security/overview", headers=adm_headers)
    assert ov.status_code == 200
    ov_data = ov.json()
    assert len(ov_data["matchAudits"]) >= 1
    assert ov_data["matchAudits"][0]["sessionId"] == sess_id

    # Admin restricts player -> verify logged & enforced -> lifts restriction -> verified restored
    restrict_res = stage16_client.post(
        "/api/v1/admin/moderation/restrict",
        json={
            "target_user_id": uid_player,
            "duration_minutes": 30,
            "reason": "Manual audit test cooldown",
        },
        headers=adm_headers,
    )
    assert restrict_res.status_code == 200
    assert restrict_res.json()["restrictedUntil"] is not None

    history_res = stage16_client.get(
        f"/api/v1/admin/security/players/{uid_player}", headers=adm_headers
    )
    assert history_res.status_code == 200
    assert history_res.json()["moderationActions"][0]["actionType"] == "temp_restrict"

    lift_res = stage16_client.post(
        "/api/v1/admin/moderation/lift",
        json={"target_user_id": uid_player, "reason": "Audit completed"},
        headers=adm_headers,
    )
    assert lift_res.status_code == 200
    assert lift_res.json()["restrictedUntil"] is None
