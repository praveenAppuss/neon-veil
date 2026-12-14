from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.core.config import Settings
from app.core.security import create_access_token


def _recv_until(ws: Any, target_type: str, max_messages: int = 10) -> dict[str, Any]:
    for _ in range(max_messages):
        msg = ws.receive_json()
        if msg.get("type") == target_type:
            return msg
    raise AssertionError(f"Did not receive event '{target_type}' within {max_messages} messages.")


def test_multiplayer_status_and_initial_rooms(client: TestClient) -> None:
    status_res = client.get("/api/v1/multiplayer/status")
    assert status_res.status_code == 200
    status_data = status_res.json()
    assert status_data["status"] == "online"
    assert status_data["transport"] == "websocket"
    assert status_data["websocketPath"] == "/api/v1/multiplayer/ws"
    assert status_data["onlinePlayers"] == 0
    assert status_data["activeRooms"] == 0
    assert status_data["minCapacity"] == 2
    assert status_data["maxCapacity"] == 4

    rooms_res = client.get("/api/v1/multiplayer/rooms")
    assert rooms_res.status_code == 200
    assert rooms_res.json()["rooms"] == []
    assert rooms_res.json()["presence"]["onlinePlayers"] == 0


def test_websocket_jwt_authentication_and_rejection(
    client: TestClient,
    test_settings: Settings,
) -> None:
    authed_settings = test_settings.model_copy(
        update={"jwt_secret_key": "stage12-test-jwt-secret-key-at-least-32-chars"}
    )
    # Use test_settings override with JWT secret configured on client app
    from app.core.config import get_settings

    client.app.dependency_overrides[get_settings] = lambda: authed_settings

    token = create_access_token(
        subject="user:42",
        settings=authed_settings,
        extra_claims={"username": "kaelen_voss"},
    )

    with client.websocket_connect(f"/api/v1/multiplayer/ws?token={token}") as ws:
        connected = ws.receive_json()
        assert connected["type"] == "connected"
        player = connected["payload"]["player"]
        assert player["playerId"] == "user:42"
        assert player["displayName"] == "kaelen_voss"
        assert player["isAuthenticated"] is True
        assert "hashed_password" not in str(connected)
        assert token not in str(connected)

        ws.send_json({"type": "ping", "timestamp": 123456})
        pong = _recv_until(ws, "pong")
        assert pong["payload"]["clientTimestamp"] == 123456
        assert isinstance(pong["payload"]["serverTimestamp"], int)

    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect("/api/v1/multiplayer/ws?token=invalid.jwt.token") as ws_bad:
            ws_bad.receive_json()
    assert exc_info.value.code == 4401


def test_room_creation_capacity_duplicate_membership_and_leave_cleanup(
    client: TestClient,
) -> None:
    with (
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=HostAlpha") as ws1,
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=RunnerBeta") as ws2,
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=RunnerGamma") as ws3,
    ):
        c1 = _recv_until(ws1, "connected")
        c2 = _recv_until(ws2, "connected")
        _recv_until(ws3, "connected")
        p1_id = c1["payload"]["player"]["playerId"]
        p2_id = c2["payload"]["player"]["playerId"]

        # Reject invalid capacity (< 2)
        ws1.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Invalid Solo",
                    "environmentId": "neon_city",
                    "missionId": "mission-01-signal-breach",
                    "capacity": 1,
                },
            }
        )
        cap_err = _recv_until(ws1, "error")
        assert cap_err["payload"]["code"] == "INVALID_CAPACITY"

        # Create 2-player squad room
        ws1.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Citadel Vanguard",
                    "environmentId": "neon_city",
                    "missionId": "mission-01-signal-breach",
                    "capacity": 2,
                },
            }
        )
        created = _recv_until(ws1, "room_joined")
        room = created["payload"]["room"]
        room_id = room["roomId"]
        assert room["capacity"] == 2
        assert room["playerCount"] == 1
        assert room["hostPlayerId"] == p1_id

        # Duplicate membership check for host trying to join same room
        ws1.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        dup_err = _recv_until(ws1, "error")
        assert dup_err["payload"]["code"] == "DUPLICATE_MEMBERSHIP"

        # Player 2 joins -> host receives player_joined & room_updated
        ws2.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        joined2 = _recv_until(ws2, "room_joined")
        assert joined2["payload"]["room"]["playerCount"] == 2

        p_joined_evt = _recv_until(ws1, "player_joined")
        assert p_joined_evt["payload"]["player"]["playerId"] == p2_id
        updated1 = _recv_until(ws1, "room_updated")
        assert updated1["payload"]["room"]["playerCount"] == 2

        # Duplicate membership check when trying to create another room while seated
        ws2.send_json(
            {
                "type": "create_room",
                "payload": {
                    "name": "Second Room",
                    "environmentId": "neon_city",
                    "missionId": "mission-01-signal-breach",
                    "capacity": 2,
                },
            }
        )
        already_err = _recv_until(ws2, "error")
        assert already_err["payload"]["code"] == "ALREADY_IN_ROOM"

        # Player 3 rejected because capacity (2) is reached
        ws3.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        full_err = _recv_until(ws3, "error")
        assert full_err["payload"]["code"] == "ROOM_FULL"

        # Host leaves -> host migrates to Player 2
        ws1.send_json({"type": "leave_room", "payload": {"roomId": room_id}})
        left1 = _recv_until(ws1, "room_left")
        assert left1["payload"]["roomId"] == room_id

        p_left_evt = _recv_until(ws2, "player_left")
        assert p_left_evt["payload"]["playerId"] == p1_id
        migrated = _recv_until(ws2, "room_updated")
        assert migrated["payload"]["room"]["playerCount"] == 1
        assert migrated["payload"]["room"]["hostPlayerId"] == p2_id

        # Player 2 leaves -> room is removed automatically
        ws2.send_json({"type": "leave_room", "payload": {"roomId": room_id}})
        _recv_until(ws2, "room_left")
        rooms_after = client.get("/api/v1/multiplayer/rooms").json()["rooms"]
        assert rooms_after == []


def test_quick_match_matchmaking_ready_broadcast_and_session_start(client: TestClient) -> None:
    with (
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=Valkyrie") as ws1,
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=Specter") as ws2,
        client.websocket_connect("/api/v1/multiplayer/ws?callsign=LateJoiner") as ws3,
    ):
        _recv_until(ws1, "connected")
        _recv_until(ws2, "connected")
        _recv_until(ws3, "connected")

        # Player 1 uses quick_match with no open rooms -> creates room
        ws1.send_json(
            {
                "type": "quick_match",
                "payload": {
                    "preferredEnvironmentId": "cyber_research",
                    "preferredMissionId": "mission-07-lab-extraction",
                    "preferredCapacity": 3,
                },
            }
        )
        qm1 = _recv_until(ws1, "room_joined")
        room_id = qm1["payload"]["room"]["roomId"]
        assert qm1["payload"]["room"]["environmentId"] == "cyber_research"
        assert qm1["payload"]["room"]["capacity"] == 3

        # Player 2 uses quick_match -> joins Player 1's waiting room
        ws2.send_json(
            {
                "type": "quick_match",
                "payload": {"preferredEnvironmentId": "cyber_research"},
            }
        )
        qm2 = _recv_until(ws2, "room_joined")
        assert qm2["payload"]["room"]["roomId"] == room_id
        assert qm2["payload"]["room"]["playerCount"] == 2

        # Cannot start session before all players ready
        ws1.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        not_ready_err = _recv_until(ws1, "error")
        assert not_ready_err["payload"]["code"] == "PLAYERS_NOT_READY"

        # Non-host cannot start session
        ws2.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        host_err = _recv_until(ws2, "error")
        assert host_err["payload"]["code"] == "HOST_ONLY"

        # Both players mark ready
        ws1.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        ws2.send_json({"type": "set_ready", "payload": {"roomId": room_id, "isReady": True}})
        _recv_until(ws1, "room_updated")
        _recv_until(ws2, "room_updated")

        # Host launches session -> both clients receive session_started
        ws1.send_json({"type": "start_session", "payload": {"roomId": room_id}})
        s1 = _recv_until(ws1, "session_started")
        s2 = _recv_until(ws2, "session_started")
        assert s1["payload"]["sessionId"] == s2["payload"]["sessionId"]
        assert s1["payload"]["room"]["status"] == "in_progress"
        assert s1["payload"]["room"]["sessionState"] == "active"

        # Closed/in-progress room cannot be joined
        ws3.send_json({"type": "join_room", "payload": {"roomId": room_id}})
        closed_err = _recv_until(ws3, "error")
        assert closed_err["payload"]["code"] == "ROOM_NOT_JOINABLE"


def test_unexpected_disconnect_cleans_up_room_and_presence(client: TestClient) -> None:
    with client.websocket_connect("/api/v1/multiplayer/ws?callsign=Anchor") as ws_keep:
        _recv_until(ws_keep, "connected")

        with client.websocket_connect("/api/v1/multiplayer/ws?callsign=Dropper") as ws_drop:
            drop_conn = _recv_until(ws_drop, "connected")
            drop_id = drop_conn["payload"]["player"]["playerId"]

            ws_drop.send_json(
                {
                    "type": "create_room",
                    "payload": {
                        "name": "Temp Signal Room",
                        "environmentId": "neon_city",
                        "missionId": "mission-01-signal-breach",
                        "capacity": 4,
                    },
                }
            )
            created = _recv_until(ws_drop, "room_joined")
            room_id = created["payload"]["room"]["roomId"]

            ws_keep.send_json({"type": "join_room", "payload": {"roomId": room_id}})
            joined = _recv_until(ws_keep, "room_joined")
            assert joined["payload"]["room"]["playerCount"] == 2

        # Exiting context closes ws_drop unexpectedly; ws_keep receives cleanup events
        left_evt = _recv_until(ws_keep, "player_left")
        assert left_evt["payload"]["playerId"] == drop_id
        updated = _recv_until(ws_keep, "room_updated")
        assert updated["payload"]["room"]["playerCount"] == 1
        assert updated["payload"]["room"]["hostPlayerId"] != drop_id

        status_res = client.get("/api/v1/multiplayer/status").json()
        assert status_res["onlinePlayers"] == 1
        assert status_res["activeRooms"] == 1
