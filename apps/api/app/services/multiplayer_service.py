from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from fastapi import WebSocket

from app.services.coop_session import CoopMatchSession
from app.services.world_progression import ALL_ENVIRONMENT_IDS, MISSION_TO_ENVIRONMENT

logger = logging.getLogger("neon_veil.multiplayer")

MIN_ROOM_CAPACITY = 2
MAX_ROOM_CAPACITY = 4


class MultiplayerError(Exception):
    """Domain error raised by multiplayer room, matchmaking, or validation logic."""

    def __init__(self, code: str, message: str) -> None:
        self.code = code
        self.message = message
        super().__init__(message)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sanitize_text(value: str, fallback: str, max_length: int) -> str:
    cleaned = re.sub(r"\s+", " ", value).strip()
    cleaned = cleaned[:max_length]
    return cleaned if cleaned else fallback


@dataclass
class ConnectedPlayer:
    player_id: str
    display_name: str
    is_authenticated: bool
    level: int
    websocket: WebSocket
    status: str = "online"
    room_id: str | None = None


@dataclass
class RoomPlayer:
    player_id: str
    display_name: str
    is_authenticated: bool
    level: int
    is_ready: bool = False
    is_host: bool = False
    joined_at: str = field(default_factory=_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return {
            "playerId": self.player_id,
            "displayName": self.display_name,
            "isAuthenticated": self.is_authenticated,
            "isReady": self.is_ready,
            "isHost": self.is_host,
            "joinedAt": self.joined_at,
            "level": self.level,
        }


@dataclass
class MultiplayerRoom:
    room_id: str
    name: str
    environment_id: str
    mission_id: str
    host_player_id: str
    capacity: int
    status: str = "waiting"
    session_state: str = "lobby"
    created_at: str = field(default_factory=_now_iso)
    players: dict[str, RoomPlayer] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "roomId": self.room_id,
            "name": self.name,
            "environmentId": self.environment_id,
            "missionId": self.mission_id,
            "hostPlayerId": self.host_player_id,
            "capacity": self.capacity,
            "playerCount": len(self.players),
            "status": self.status,
            "sessionState": self.session_state,
            "players": [p.to_dict() for p in self.players.values()],
            "createdAt": self.created_at,
        }


class MultiplayerHub:
    """In-memory WebSocket connection, presence, room, and matchmaking coordinator."""

    def __init__(self) -> None:
        self._connections: dict[str, ConnectedPlayer] = {}
        self._rooms: dict[str, MultiplayerRoom] = {}
        self._sessions: dict[str, CoopMatchSession] = {}
        self._completed_receipts: dict[str, dict[str, dict[str, Any]]] = {}
        self._session_audits: dict[str, dict[str, Any]] = {}
        self._match_history: dict[str, list[dict[str, Any]]] = {}
        self._ws_violation_times: dict[str, list[float]] = {}

    def get_completed_receipt(
        self,
        *,
        session_id: str,
        player_id: str,
    ) -> dict[str, Any] | None:
        return self._completed_receipts.get(session_id, {}).get(player_id)

    def get_session_audit(self, session_id: str) -> dict[str, Any] | None:
        return self._session_audits.get(session_id)

    def _record_ws_violation(self, player_id: str) -> bool:
        """Tracks malformed/invalid WS events in a 15s window; returns True on flood."""
        now = time.monotonic()
        cutoff = now - 15.0
        history = [t for t in self._ws_violation_times.get(player_id, []) if t > cutoff]
        history.append(now)
        self._ws_violation_times[player_id] = history
        return len(history) >= 10

    def get_match_history(self, player_id: str) -> list[dict[str, Any]]:
        return list(self._match_history.get(player_id, []))

    def get_status_snapshot(self) -> dict[str, Any]:
        active_rooms = sum(1 for r in self._rooms.values() if r.status != "closed")
        return {
            "status": "online",
            "transport": "websocket",
            "websocketPath": "/api/v1/multiplayer/ws",
            "onlinePlayers": len(self._connections),
            "activeRooms": active_rooms,
            "minCapacity": MIN_ROOM_CAPACITY,
            "maxCapacity": MAX_ROOM_CAPACITY,
        }

    def get_presence_snapshot(self) -> dict[str, Any]:
        active_rooms = sum(1 for r in self._rooms.values() if r.status != "closed")
        return {
            "onlinePlayers": len(self._connections),
            "activeRooms": active_rooms,
            "players": [
                {
                    "playerId": p.player_id,
                    "displayName": p.display_name,
                    "status": p.status,
                    "roomId": p.room_id,
                }
                for p in self._connections.values()
            ],
        }

    def list_rooms(self) -> list[dict[str, Any]]:
        return [
            room.to_dict()
            for room in self._rooms.values()
            if room.status != "closed"
        ]

    async def register_connection(
        self,
        websocket: WebSocket,
        player_id: str,
        display_name: str,
        is_authenticated: bool,
        level: int = 1,
    ) -> ConnectedPlayer:
        # Close any stale socket if the same player_id reconnects before disconnect completes.
        existing = self._connections.get(player_id)
        if existing is not None:
            await self.unregister_connection(player_id)

        player = ConnectedPlayer(
            player_id=player_id,
            display_name=_sanitize_text(display_name, "Operative", 28),
            is_authenticated=is_authenticated,
            level=max(1, int(level)),
            websocket=websocket,
        )
        self._connections[player_id] = player

        identity = {
            "playerId": player.player_id,
            "displayName": player.display_name,
            "isAuthenticated": player.is_authenticated,
            "isReady": False,
            "isHost": False,
            "joinedAt": _now_iso(),
            "level": player.level,
        }

        await self._safe_send(
            player_id,
            {
                "type": "connected",
                "payload": {
                    "player": identity,
                    "presence": self.get_presence_snapshot(),
                    "rooms": self.list_rooms(),
                },
            },
        )
        await self._broadcast_presence(exclude_player_id=player_id)
        return player

    async def unregister_connection(self, player_id: str) -> None:
        player = self._connections.pop(player_id, None)
        self._ws_violation_times.pop(player_id, None)
        if player is None:
            return

        if player.room_id:
            await self._cleanup_room_membership(player_id, player.room_id)

        await self._broadcast_rooms_list()
        await self._broadcast_presence()

    async def handle_raw_event(self, player_id: str, data: Any) -> None:
        if not isinstance(data, dict):
            flooded = self._record_ws_violation(player_id)
            code = "SUSPICIOUS_WEBSOCKET_FLOOD" if flooded else "INVALID_EVENT"
            msg = (
                "Too many invalid WebSocket frames detected."
                if flooded
                else "Event payload must be an object."
            )
            await self._send_error(player_id, code, msg)
            if flooded:
                raise MultiplayerError("SUSPICIOUS_WEBSOCKET_FLOOD", msg)
            return

        event_type = data.get("type")
        if not isinstance(event_type, str):
            flooded = self._record_ws_violation(player_id)
            code = "SUSPICIOUS_WEBSOCKET_FLOOD" if flooded else "INVALID_EVENT"
            await self._send_error(player_id, code, "Event type is required.")
            if flooded:
                raise MultiplayerError("SUSPICIOUS_WEBSOCKET_FLOOD", "Malformed WS flood.")
            return

        try:
            if event_type == "ping":
                client_ts = data.get("timestamp")
                server_ts = int(datetime.now(timezone.utc).timestamp() * 1000)
                await self._safe_send(
                    player_id,
                    {
                        "type": "pong",
                        "payload": {
                            "serverTimestamp": server_ts,
                            "clientTimestamp": client_ts if isinstance(client_ts, (int, float)) else None,
                        },
                    },
                )
                return

            if event_type == "list_rooms":
                await self._safe_send(
                    player_id,
                    {"type": "rooms_list", "payload": {"rooms": self.list_rooms()}},
                )
                return

            payload = data.get("payload")
            if event_type == "create_room":
                if not isinstance(payload, dict):
                    raise MultiplayerError("INVALID_PAYLOAD", "Room creation payload is required.")
                await self.create_room(
                    player_id=player_id,
                    name=str(payload.get("name", "")),
                    environment_id=str(payload.get("environmentId", "neon_city")),
                    mission_id=str(payload.get("missionId", "mission-01-signal-breach")),
                    capacity=payload.get("capacity", MAX_ROOM_CAPACITY),
                )
                return

            if event_type == "join_room":
                if not isinstance(payload, dict) or not isinstance(payload.get("roomId"), str):
                    raise MultiplayerError("INVALID_PAYLOAD", "A valid roomId is required.")
                await self.join_room(player_id=player_id, room_id=payload["roomId"])
                return

            if event_type == "leave_room":
                room_id = payload.get("roomId") if isinstance(payload, dict) else None
                await self.leave_room(player_id=player_id, room_id=room_id)
                return

            if event_type == "quick_match":
                prefs = payload if isinstance(payload, dict) else {}
                await self.quick_match(
                    player_id=player_id,
                    preferred_environment_id=prefs.get("preferredEnvironmentId"),
                    preferred_mission_id=prefs.get("preferredMissionId"),
                    preferred_capacity=prefs.get("preferredCapacity"),
                )
                return

            if event_type == "set_ready":
                if (
                    not isinstance(payload, dict)
                    or not isinstance(payload.get("roomId"), str)
                    or not isinstance(payload.get("isReady"), bool)
                ):
                    raise MultiplayerError(
                        "INVALID_PAYLOAD", "roomId (string) and isReady (boolean) are required."
                    )
                await self.set_ready(
                    player_id=player_id,
                    room_id=payload["roomId"],
                    is_ready=payload["isReady"],
                )
                return

            if event_type == "start_session":
                if not isinstance(payload, dict) or not isinstance(payload.get("roomId"), str):
                    raise MultiplayerError("INVALID_PAYLOAD", "A valid roomId is required.")
                await self.start_session(player_id=player_id, room_id=payload["roomId"])
                return

            if event_type == "player_sync":
                await self.handle_player_sync(player_id=player_id, payload=payload)
                return

            if event_type == "coop_attack":
                await self.handle_coop_attack(player_id=player_id, payload=payload)
                return

            if event_type == "coop_objective_action":
                await self.handle_coop_objective_action(player_id=player_id, payload=payload)
                return

            if event_type == "team_chat":
                await self.handle_team_chat(player_id=player_id, payload=payload)
                return

            raise MultiplayerError("UNSUPPORTED_EVENT", f"Unsupported event type '{event_type}'.")
        except MultiplayerError as exc:
            await self._send_error(player_id, exc.code, exc.message)
            if exc.code in {
                "INVALID_PAYLOAD",
                "UNSUPPORTED_EVENT",
                "INVALID_WEAPON_USAGE",
                "INVALID_TELEPORTATION",
                "IMPOSSIBLE_MOVEMENT_SPEED",
                "INVALID_HEALTH_STATE",
                "ABNORMAL_DAMAGE_REJECTED",
            }:
                if self._record_ws_violation(player_id):
                    await self._send_error(
                        player_id,
                        "SUSPICIOUS_WEBSOCKET_FLOOD",
                        "Repeated invalid WebSocket messages detected; closing uplink.",
                    )
                    raise MultiplayerError(
                        "SUSPICIOUS_WEBSOCKET_FLOOD",
                        "Repeated suspicious WebSocket messages.",
                    ) from exc

    async def create_room(
        self,
        player_id: str,
        name: str,
        environment_id: str,
        mission_id: str,
        capacity: Any,
    ) -> dict[str, Any]:
        player = self._require_connected_player(player_id)
        if player.room_id is not None:
            raise MultiplayerError(
                "ALREADY_IN_ROOM",
                "Leave your current room before creating another squad room.",
            )

        clean_name = _sanitize_text(name, "", 40)
        if not clean_name:
            raise MultiplayerError("INVALID_ROOM_NAME", "Room name cannot be empty.")

        if environment_id not in ALL_ENVIRONMENT_IDS:
            raise MultiplayerError("INVALID_ENVIRONMENT_ID", f"Unknown environment '{environment_id}'.")

        if mission_id not in MISSION_TO_ENVIRONMENT:
            raise MultiplayerError("INVALID_MISSION_ID", f"Unknown mission '{mission_id}'.")

        if MISSION_TO_ENVIRONMENT[mission_id] != environment_id:
            raise MultiplayerError(
                "MISSION_ENVIRONMENT_MISMATCH",
                f"Mission '{mission_id}' does not belong to '{environment_id}'.",
            )

        if (
            not isinstance(capacity, int)
            or isinstance(capacity, bool)
            or capacity < MIN_ROOM_CAPACITY
            or capacity > MAX_ROOM_CAPACITY
        ):
            raise MultiplayerError(
                "INVALID_CAPACITY",
                f"Room capacity must be between {MIN_ROOM_CAPACITY} and {MAX_ROOM_CAPACITY} players.",
            )

        room_id = f"room-{uuid4().hex[:8]}"
        host_member = RoomPlayer(
            player_id=player.player_id,
            display_name=player.display_name,
            is_authenticated=player.is_authenticated,
            level=player.level,
            is_ready=False,
            is_host=True,
        )
        room = MultiplayerRoom(
            room_id=room_id,
            name=clean_name,
            environment_id=environment_id,
            mission_id=mission_id,
            host_player_id=player.player_id,
            capacity=capacity,
            players={player.player_id: host_member},
        )
        self._rooms[room_id] = room
        player.room_id = room_id
        player.status = "in_lobby"

        room_dict = room.to_dict()
        await self._safe_send(player_id, {"type": "room_joined", "payload": {"room": room_dict}})
        await self._broadcast_rooms_list()
        await self._broadcast_presence()
        return room_dict

    async def join_room(self, player_id: str, room_id: str) -> dict[str, Any]:
        player = self._require_connected_player(player_id)
        if player.room_id is not None:
            if player.room_id == room_id:
                raise MultiplayerError("DUPLICATE_MEMBERSHIP", "You are already inside this room.")
            raise MultiplayerError(
                "ALREADY_IN_ROOM",
                "Leave your current room before joining another room.",
            )

        room = self._rooms.get(room_id)
        if room is None:
            raise MultiplayerError("ROOM_NOT_FOUND", f"Room '{room_id}' does not exist.")

        if room.status != "waiting" or room.session_state in ("active", "ended"):
            raise MultiplayerError("ROOM_NOT_JOINABLE", "This squad room is already active or closed.")

        if player.player_id in room.players:
            raise MultiplayerError("DUPLICATE_MEMBERSHIP", "You are already inside this room.")

        if len(room.players) >= room.capacity:
            raise MultiplayerError("ROOM_FULL", "This squad room has reached maximum capacity.")

        member = RoomPlayer(
            player_id=player.player_id,
            display_name=player.display_name,
            is_authenticated=player.is_authenticated,
            level=player.level,
            is_ready=False,
            is_host=False,
        )
        room.players[player.player_id] = member
        player.room_id = room.room_id
        player.status = "in_lobby"

        room_dict = room.to_dict()
        await self._safe_send(player_id, {"type": "room_joined", "payload": {"room": room_dict}})
        await self._broadcast_to_room(
            room.room_id,
            {"type": "player_joined", "payload": {"roomId": room.room_id, "player": member.to_dict()}},
            exclude_player_id=player_id,
        )
        await self._broadcast_to_room(
            room.room_id,
            {"type": "room_updated", "payload": {"room": room_dict}},
            exclude_player_id=player_id,
        )
        await self._broadcast_rooms_list()
        await self._broadcast_presence()
        return room_dict

    async def leave_room(
        self,
        player_id: str,
        room_id: str | None = None,
        *,
        notify_leaver: bool = True,
    ) -> None:
        player = self._require_connected_player(player_id)
        target_room_id = room_id or player.room_id
        if not target_room_id or player.room_id != target_room_id:
            raise MultiplayerError("NOT_IN_ROOM", "You are not currently inside that room.")

        player.room_id = None
        player.status = "online"

        await self._cleanup_room_membership(player_id, target_room_id)

        if notify_leaver:
            await self._safe_send(
                player_id,
                {"type": "room_left", "payload": {"roomId": target_room_id}},
            )
        await self._broadcast_rooms_list()
        await self._broadcast_presence()

    async def _cleanup_room_membership(self, player_id: str, target_room_id: str) -> None:
        room = self._rooms.get(target_room_id)
        if room is None:
            return

        room.players.pop(player_id, None)

        if not room.players:
            room.status = "closed"
            room.session_state = "ended"
            self._rooms.pop(room.room_id, None)
            self._sessions.pop(room.room_id, None)
        else:
            if room.host_player_id == player_id:
                next_host = next(iter(room.players.values()))
                next_host.is_host = True
                room.host_player_id = next_host.player_id

            coop = self._sessions.get(room.room_id)
            if coop is not None:
                coop.mark_player_disconnected(player_id)

            room_dict = room.to_dict()
            await self._broadcast_to_room(
                room.room_id,
                {
                    "type": "player_left",
                    "payload": {"roomId": room.room_id, "playerId": player_id},
                },
            )
            await self._broadcast_to_room(
                room.room_id,
                {"type": "room_updated", "payload": {"room": room_dict}},
            )
            if coop is not None:
                await self._broadcast_to_room(
                    room.room_id,
                    {"type": "coop_state_sync", "payload": {"coopState": coop.to_snapshot()}},
                )

    async def quick_match(
        self,
        player_id: str,
        preferred_environment_id: str | None = None,
        preferred_mission_id: str | None = None,
        preferred_capacity: Any = None,
    ) -> dict[str, Any]:
        player = self._require_connected_player(player_id)
        if player.room_id is not None:
            raise MultiplayerError(
                "ALREADY_IN_ROOM",
                "Leave your current room before starting quick-match matchmaking.",
            )

        candidates = [
            room
            for room in self._rooms.values()
            if room.status == "waiting"
            and room.session_state == "lobby"
            and len(room.players) < room.capacity
        ]

        if candidates:
            def _score(room: MultiplayerRoom) -> tuple[int, int, float]:
                mission_match = 1 if preferred_mission_id and room.mission_id == preferred_mission_id else 0
                env_match = 1 if preferred_environment_id and room.environment_id == preferred_environment_id else 0
                fill_ratio = len(room.players) / max(1, room.capacity)
                return (mission_match, env_match, fill_ratio)

            best_room = max(candidates, key=_score)
            return await self.join_room(player_id=player_id, room_id=best_room.room_id)

        env_id = (
            preferred_environment_id
            if preferred_environment_id in ALL_ENVIRONMENT_IDS
            else "neon_city"
        )
        default_mission = next(
            (m for m, e in MISSION_TO_ENVIRONMENT.items() if e == env_id),
            "mission-01-signal-breach",
        )
        mission_id = (
            preferred_mission_id
            if preferred_mission_id in MISSION_TO_ENVIRONMENT
            and MISSION_TO_ENVIRONMENT[preferred_mission_id] == env_id
            else default_mission
        )
        cap = (
            preferred_capacity
            if isinstance(preferred_capacity, int)
            and not isinstance(preferred_capacity, bool)
            and MIN_ROOM_CAPACITY <= preferred_capacity <= MAX_ROOM_CAPACITY
            else MAX_ROOM_CAPACITY
        )
        return await self.create_room(
            player_id=player_id,
            name=f"{player.display_name}'s Squad",
            environment_id=env_id,
            mission_id=mission_id,
            capacity=cap,
        )

    async def set_ready(self, player_id: str, room_id: str, is_ready: bool) -> dict[str, Any]:
        player = self._require_connected_player(player_id)
        if player.room_id != room_id or room_id not in self._rooms:
            raise MultiplayerError("NOT_IN_ROOM", "You must join this room before updating ready state.")

        room = self._rooms[room_id]
        if room.status != "waiting":
            raise MultiplayerError("ROOM_NOT_WAITING", "Cannot change ready state after session start.")

        member = room.players.get(player_id)
        if member is None:
            raise MultiplayerError("NOT_IN_ROOM", "Player is not a member of this room.")

        member.is_ready = bool(is_ready)
        room_dict = room.to_dict()
        await self._broadcast_to_room(
            room.room_id,
            {"type": "room_updated", "payload": {"room": room_dict}},
        )
        await self._broadcast_rooms_list()
        return room_dict

    async def start_session(self, player_id: str, room_id: str) -> dict[str, Any]:
        player = self._require_connected_player(player_id)
        if player.room_id != room_id or room_id not in self._rooms:
            raise MultiplayerError("NOT_IN_ROOM", "You are not inside this room.")

        room = self._rooms[room_id]
        if room.host_player_id != player_id:
            raise MultiplayerError("HOST_ONLY", "Only the room host can launch the session.")

        if room.status != "waiting":
            raise MultiplayerError("SESSION_ALREADY_ACTIVE", "This room session has already launched.")

        unready = [p.display_name for p in room.players.values() if not p.is_ready]
        if unready:
            raise MultiplayerError(
                "PLAYERS_NOT_READY",
                f"All squad members must be ready first ({', '.join(unready)}).",
            )

        room.status = "in_progress"
        room.session_state = "active"
        for pid in room.players:
            conn = self._connections.get(pid)
            if conn is not None:
                conn.status = "in_match"

        room_dict = room.to_dict()
        session_id = f"session-{uuid4().hex[:10]}"
        coop = CoopMatchSession(
            session_id=session_id,
            room_id=room.room_id,
            mission_id=room.mission_id,
            environment_id=room.environment_id,
            players=room_dict["players"],
        )
        self._sessions[room.room_id] = coop

        session_payload = {
            "room": room_dict,
            "sessionId": session_id,
            "startedAt": coop.started_at,
            "coopState": coop.to_snapshot(),
        }
        await self._broadcast_to_room(
            room.room_id,
            {"type": "session_started", "payload": session_payload},
        )
        await self._broadcast_to_room(
            room.room_id,
            {"type": "coop_state_sync", "payload": {"coopState": coop.to_snapshot()}},
        )
        await self._broadcast_rooms_list()
        await self._broadcast_presence()
        return session_payload

    async def handle_player_sync(self, player_id: str, payload: Any) -> None:
        player = self._require_connected_player(player_id)
        if not isinstance(payload, dict) or payload.get("roomId") != player.room_id:
            raise MultiplayerError("NOT_IN_ROOM", "You must belong to the active co-op room.")
        coop = self._sessions.get(player.room_id)
        if coop is None:
            raise MultiplayerError("COOP_SESSION_NOT_FOUND", "Co-op match has not started.")
        try:
            updated_player, failure_reason = coop.update_player_state(player_id, payload)
        except (ValueError, KeyError, TypeError) as exc:
            err_code = str(exc)
            known_codes = {
                "INVALID_TELEPORTATION",
                "IMPOSSIBLE_MOVEMENT_SPEED",
                "INVALID_HEALTH_STATE",
                "PLAYER_DOWNED",
                "INVALID_MOVEMENT_VECTOR",
            }
            raise MultiplayerError(
                err_code if err_code in known_codes else "INVALID_PLAYER_SYNC",
                err_code,
            ) from exc

        await self._broadcast_to_room(
            coop.room_id,
            {
                "type": "player_state_updated",
                "payload": {"roomId": coop.room_id, "player": updated_player.to_dict()},
            },
            exclude_player_id=player_id,
        )
        if failure_reason:
            await self._broadcast_to_room(
                coop.room_id,
                {
                    "type": "coop_mission_failed",
                    "payload": {
                        "sessionId": coop.session_id,
                        "roomId": coop.room_id,
                        "reason": failure_reason,
                    },
                },
            )

    async def handle_coop_attack(self, player_id: str, payload: Any) -> None:
        player = self._require_connected_player(player_id)
        if not isinstance(payload, dict) or payload.get("roomId") != player.room_id:
            raise MultiplayerError("NOT_IN_ROOM", "You must belong to the active co-op room.")
        coop = self._sessions.get(player.room_id)
        if coop is None:
            raise MultiplayerError("COOP_SESSION_NOT_FOUND", "Co-op match has not started.")

        target_id = payload.get("targetId")
        weapon_id = str(payload.get("weaponId", "pistol"))
        raw_damage = payload.get("rawDamage", 0)
        if not isinstance(target_id, str) or not isinstance(raw_damage, (int, float)):
            raise MultiplayerError("INVALID_ATTACK", "Valid targetId and rawDamage are required.")

        try:
            result = coop.apply_attack(
                player_id,
                target_id=target_id,
                weapon_id=weapon_id,
                raw_damage=float(raw_damage),
            )
        except ValueError as exc:
            code = str(exc)
            raise MultiplayerError(code, f"Co-op attack rejected ({code}).") from exc

        await self._broadcast_to_room(
            coop.room_id,
            {
                "type": "coop_enemy_updated",
                "payload": {
                    "roomId": coop.room_id,
                    "enemy": result["enemy"],
                    "attackerPlayerId": result["attackerPlayerId"],
                    "damageApplied": result["damageApplied"],
                    "attackerStats": result["attackerStats"],
                },
            },
        )
        if result["objectiveChanged"]:
            await self._broadcast_to_room(
                coop.room_id,
                {
                    "type": "coop_objective_updated",
                    "payload": {
                        "roomId": coop.room_id,
                        "objectives": [o.to_dict() for o in coop.objectives],
                        "notification": f"{player.display_name} neutralized {result['enemy']['name']}!",
                    },
                },
            )
        if result["completionPayload"]:
            await self._finalize_coop_completion(coop, result["completionPayload"])

    async def handle_coop_objective_action(self, player_id: str, payload: Any) -> None:
        player = self._require_connected_player(player_id)
        if not isinstance(payload, dict) or payload.get("roomId") != player.room_id:
            raise MultiplayerError("NOT_IN_ROOM", "You must belong to the active co-op room.")
        coop = self._sessions.get(player.room_id)
        if coop is None:
            raise MultiplayerError("COOP_SESSION_NOT_FOUND", "Co-op match has not started.")

        action_type = str(payload.get("actionType", ""))
        target_id = str(payload.get("targetId", ""))
        try:
            result = coop.apply_objective_action(
                player_id,
                action_type=action_type,
                target_id=target_id,
            )
        except ValueError as exc:
            code = str(exc)
            raise MultiplayerError(code, f"Objective action rejected ({code}).") from exc

        await self._broadcast_to_room(
            coop.room_id,
            {
                "type": "coop_objective_updated",
                "payload": {
                    "roomId": coop.room_id,
                    "objectives": result["objectives"],
                    "notification": result["notification"],
                },
            },
        )
        if result["completionPayload"]:
            await self._finalize_coop_completion(coop, result["completionPayload"])

    async def handle_team_chat(self, player_id: str, payload: Any) -> None:
        player = self._require_connected_player(player_id)
        if not isinstance(payload, dict) or payload.get("roomId") != player.room_id:
            raise MultiplayerError("NOT_IN_ROOM", "Join a squad room before sending team chat.")
        coop = self._sessions.get(player.room_id)
        if coop is None:
            raise MultiplayerError("COOP_SESSION_NOT_FOUND", "Team chat requires an active co-op match.")
        raw_text = str(payload.get("text", ""))
        try:
            msg = coop.add_chat_message(player_id, raw_text)
        except ValueError as exc:
            code = str(exc)
            raise MultiplayerError(code, f"Chat message rejected ({code}).") from exc

        await self._broadcast_to_room(
            coop.room_id,
            {
                "type": "coop_chat_message",
                "payload": {"roomId": coop.room_id, "message": msg},
            },
        )

    async def _finalize_coop_completion(
        self,
        coop: CoopMatchSession,
        completion_payload: dict[str, Any],
    ) -> None:
        receipt_map: dict[str, dict[str, Any]] = {}
        for reward in completion_payload["individualRewards"]:
            pid = str(reward["playerId"])
            entry = {
                **reward,
                "missionId": completion_payload["missionId"],
                "bossDefeatedId": completion_payload["bossDefeatedId"],
                "completedAt": completion_payload["completedAt"],
            }
            receipt_map[pid] = entry
            history_list = self._match_history.setdefault(pid, [])
            history_list.insert(
                0,
                {
                    "sessionId": completion_payload["sessionId"],
                    "missionId": completion_payload["missionId"],
                    "xpEarned": reward["xpEarned"],
                    "creditsEarned": reward["creditsEarned"],
                    "damageDealt": reward["damageDealt"],
                    "eliminations": reward["eliminations"],
                    "completedAt": completion_payload["completedAt"],
                },
            )
            if len(history_list) > 25:
                del history_list[25:]

        self._completed_receipts[coop.session_id] = receipt_map
        self._session_audits[coop.session_id] = {
            "sessionId": coop.session_id,
            "roomId": coop.room_id,
            "missionId": coop.mission_id,
            "environmentId": coop.environment_id,
            "status": coop.status,
            "totalTeamEliminations": completion_payload["totalTeamEliminations"],
            "bossDefeatedId": completion_payload["bossDefeatedId"],
            "flagsCount": coop.flags_count,
            "securityFlags": list(coop.security_flags),
            "participantSummary": completion_payload["individualRewards"],
        }
        room = self._rooms.get(coop.room_id)
        if room is not None:
            room.session_state = "ended"
        await self._broadcast_to_room(
            coop.room_id,
            {"type": "coop_mission_completed", "payload": completion_payload},
        )

    def _require_connected_player(self, player_id: str) -> ConnectedPlayer:
        player = self._connections.get(player_id)
        if player is None:
            raise MultiplayerError("NOT_CONNECTED", "Active WebSocket session is required.")
        return player

    async def _send_error(self, player_id: str, code: str, message: str) -> None:
        await self._safe_send(
            player_id,
            {"type": "error", "payload": {"code": code, "message": message}},
        )

    async def shutdown(self) -> None:
        """Closes remaining WebSocket clients and clears rooms cleanly during shutdown."""
        for pid, conn in list(self._connections.items()):
            try:
                await conn.websocket.close(code=1001, reason="Server shutting down")
            except Exception:
                logger.debug("Ignoring socket close failure on shutdown for %s.", pid)
        self._connections.clear()
        self._rooms.clear()
        self._sessions.clear()

    async def _safe_send(self, player_id: str, envelope: dict[str, Any]) -> bool:
        conn = self._connections.get(player_id)
        if conn is None:
            return False
        try:
            await conn.websocket.send_json(envelope)
            return True
        except Exception:
            logger.debug("WebSocket send failed for %s; connection closing.", player_id)
            return False

    async def _broadcast_to_room(
        self,
        room_id: str,
        envelope: dict[str, Any],
        *,
        exclude_player_id: str | None = None,
    ) -> None:
        room = self._rooms.get(room_id)
        if room is None:
            return
        for pid in list(room.players.keys()):
            if exclude_player_id and pid == exclude_player_id:
                continue
            await self._safe_send(pid, envelope)

    async def _broadcast_rooms_list(self) -> None:
        payload = {"type": "rooms_list", "payload": {"rooms": self.list_rooms()}}
        # Broadcast full room directory selectively to connected lobby browsers.
        for pid, conn in list(self._connections.items()):
            if conn.room_id is None:
                await self._safe_send(pid, payload)

    async def _broadcast_presence(self, *, exclude_player_id: str | None = None) -> None:
        payload = {"type": "presence_updated", "payload": self.get_presence_snapshot()}
        for pid in list(self._connections.keys()):
            if exclude_player_id and pid == exclude_player_id:
                continue
            await self._safe_send(pid, payload)
