from __future__ import annotations

from collections.abc import Generator
import time
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.config import Settings, get_settings
from app.main import create_app
from app.models import Base


def _recv_until(ws: Any, target_type: str, max_messages: int = 16) -> dict[str, Any]:
    for _ in range(max_messages):
        msg = ws.receive_json()
        if msg.get("type") == target_type:
            return msg
        if target_type != "error" and msg.get("type") == "error":
            raise AssertionError(f"Unexpected server error while waiting for '{target_type}': {msg}")
    raise AssertionError(f"Did not receive event '{target_type}' within {max_messages} messages.")


@pytest.fixture()
def coop_client(test_settings: Settings) -> Generator[TestClient, None, None]:
    authed_settings = test_settings.model_copy(
        update={"jwt_secret_key": "stage15-coop-test-jwt-secret-key-at-least-32-chars"}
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

    app = create_app(settings_override=authed_settings)
    app.dependency_overrides[get_settings] = lambda: authed_settings
    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def _register_and_get_token(client: TestClient, username: str, email: str) -> str:
    res = client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email,
            "password": "StrongCyberPassword9!",
        },
    )
    assert res.status_code == 201
    return str(res.json()["access_token"])


def test_coop_player_sync_combat_chat_objectives_and_reward_dedup(
    coop_client: TestClient,
) -> None:
    token1 = _register_and_get_token(coop_client, "coop_alpha", "alpha15@neonveil.local")
    token2 = _register_and_get_token(coop_client, "coop_bravo", "bravo15@neonveil.local")
    headers1 = {"Authorization": f"Bearer {token1}"}
    headers2 = {"Authorization": f"Bearer {token2}"}

    with (
        coop_client.websocket_connect(f"/api/v1/multiplayer/ws?token={token1}") as ws1,
        coop_client.websocket_connect(f"/api/v1/multiplayer/ws?token={token2}") as ws2,
    ):
        c1 = _recv_until(ws1, "connected")
        c2 = _recv_until(ws2, "connected")
        p1_id = c1["payload"]["player"]["playerId"]
        p2_id = c2["payload"]["player"]["playerId"]

        # Create room for Mission 01 Co-op and join second player
        ws1.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Co-op Vanguard",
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

        # Launch cooperative session -> both players receive session_started + coop_state_sync
        ws1.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        started1 = _recv_until(ws1, "session_started")
        _recv_until(ws2, "session_started")
        sync1 = _recv_until(ws1, "coop_state_sync")
        sync2 = _recv_until(ws2, "coop_state_sync")
        session_id = started1["payload"]["sessionId"]
        assert len(sync1["payload"]["coopState"]["players"]) == 2
        assert len(sync2["payload"]["coopState"]["enemies"]) == 5

        # 1. Player position & movement synchronization
        ws1.send_json(
            {
                "type": "player_sync",
                "payload": {
                    "roomId": room_id,
                    "x": 510,
                    "y": 790,
                    "vx": 180,
                    "vy": 0,
                    "angleRad": 0.25,
                    "animState": "moving",
                    "hp": 95,
                    "maxHp": 100,
                },
            }
        )
        p_upd = _recv_until(ws2, "player_state_updated")
        assert p_upd["payload"]["player"]["playerId"] == p1_id
        assert p_upd["payload"]["player"]["x"] == 510
        assert p_upd["payload"]["player"]["animState"] == "moving"

        # 2. Team chat sanitization (escapes HTML) + spam throttle
        ws1.send_json(
            {
                "type": "team_chat",
                "payload": {"roomId": room_id, "text": "<script>alert(1)</script> Watch east!"},
            }
        )
        chat2 = _recv_until(ws2, "coop_chat_message")
        assert "&lt;script&gt;alert(1)&lt;/script&gt;" in chat2["payload"]["message"]["text"]
        assert chat2["payload"]["message"]["displayName"] == "coop_alpha"

        for _ in range(6):
            ws2.send_json({"type": "team_chat", "payload": {"roomId": room_id, "text": "spam"}})
        spam_err = _recv_until(ws2, "error")
        assert spam_err["payload"]["code"] == "CHAT_RATE_LIMITED"

        # 3. Server-validated co-op combat (caps exaggerated damage, rejects duplicate defeats)
        ws1.send_json(
            {
                "type": "coop_attack",
                "payload": {
                    "roomId": room_id,
                    "targetId": "coop-e1",
                    "weaponId": "pistol",
                    "rawDamage": 9999,
                },
            }
        )
        atk1 = _recv_until(ws2, "coop_enemy_updated")
        _recv_until(ws1, "coop_enemy_updated")
        # Pistol cap is 60 DMG -> enemy 95 HP becomes 35 HP
        assert atk1["payload"]["damageApplied"] == 60
        assert atk1["payload"]["enemy"]["hp"] == 35
        assert atk1["payload"]["enemy"]["defeated"] is False

        # Player 2 finishes coop-e1
        ws2.send_json(
            {
                "type": "coop_attack",
                "payload": {
                    "roomId": room_id,
                    "targetId": "coop-e1",
                    "weaponId": "energy_weapon",
                    "rawDamage": 50,
                },
            }
        )
        atk2 = _recv_until(ws1, "coop_enemy_updated")
        assert atk2["payload"]["enemy"]["defeated"] is True
        assert atk2["payload"]["attackerStats"]["playerId"] == p2_id
        assert atk2["payload"]["attackerStats"]["kills"] == 1
        _recv_until(ws1, "coop_objective_updated")

        # Attacking an already defeated enemy is rejected cleanly
        time.sleep(0.07)
        ws1.send_json(
            {
                "type": "coop_attack",
                "payload": {
                    "roomId": room_id,
                    "targetId": "coop-e1",
                    "weaponId": "pistol",
                    "rawDamage": 20,
                },
            }
        )
        dead_err = _recv_until(ws1, "error")
        assert dead_err["payload"]["code"] == "TARGET_ALREADY_DEFEATED"

        # Defeat remaining 4 enemies cleanly across team + activate 2 relays
        for enemy_id in ("coop-e2", "coop-e3", "coop-e4", "coop-e5"):
            for _ in range(5):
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
                "payload": {"roomId": room_id, "actionType": "activate_point", "targetId": "relay-1"},
            }
        )
        _recv_until(ws1, "coop_objective_updated")

        # Duplicate target activation rejected
        ws1.send_json(
            {
                "type": "coop_objective_action",
                "payload": {"roomId": room_id, "actionType": "activate_point", "targetId": "relay-1"},
            }
        )
        dup_obj_err = _recv_until(ws1, "error")
        assert dup_obj_err["payload"]["code"] == "DUPLICATE_OBJECTIVE_ACTION"

        ws2.send_json(
            {
                "type": "coop_objective_action",
                "payload": {"roomId": room_id, "actionType": "activate_point", "targetId": "relay-2"},
            }
        )
        done1 = _recv_until(ws1, "coop_mission_completed")
        done2 = _recv_until(ws2, "coop_mission_completed")
        assert done1["payload"]["sessionId"] == session_id
        assert len(done2["payload"]["individualRewards"]) == 2

    # 4. Individual progression reward claim + duplicate claim guard + Team Player achievement unlock
    claim1 = coop_client.post(
        "/api/v1/multiplayer/sessions/claim-reward",
        json={"session_id": session_id},
        headers=headers1,
    )
    assert claim1.status_code == 200
    c1_data = claim1.json()
    assert c1_data["claimed"] is True
    assert c1_data["xpEarned"] > 0
    assert c1_data["multiplayerVictories"] == 1

    # Re-claiming same session must NOT award duplicate XP
    claim1_dup = coop_client.post(
        "/api/v1/multiplayer/sessions/claim-reward",
        json={"session_id": session_id},
        headers=headers1,
    )
    assert claim1_dup.status_code == 200
    assert claim1_dup.json()["claimed"] is False
    assert claim1_dup.json()["newTotalXp"] == c1_data["newTotalXp"]

    # Fabricated session id rejected cleanly
    bad_claim = coop_client.post(
        "/api/v1/multiplayer/sessions/claim-reward",
        json={"session_id": "fake-session-999"},
        headers=headers2,
    )
    assert bad_claim.status_code == 404

    # Verify Team Player achievement unlocked for player 1!
    achv = coop_client.get("/api/v1/achievements?category=multiplayer", headers=headers1).json()
    team_player = next(a for a in achv["achievements"] if a["id"] == "team_player")
    assert team_player["unlocked"] is True

    # Verify match history recorded for player 2 as well
    hist2 = coop_client.get("/api/v1/multiplayer/history", headers=headers2)
    assert hist2.status_code == 200
    assert hist2.json()["entries"][0]["sessionId"] == session_id
