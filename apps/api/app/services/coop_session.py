from __future__ import annotations

import html
import math
import re
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from app.services.world_progression import BOSS_FIRST_CLEAR_CREDITS, MISSION_EXPECTED_BOSS

CHAT_MAX_LENGTH = 240
CHAT_MAX_HISTORY = 50
CHAT_WINDOW_SECONDS = 5.0
CHAT_MAX_BURST = 5
ATTACK_MIN_INTERVAL_SEC = 0.06

WEAPON_MAX_DAMAGE: dict[str, int] = {
    "pistol": 60,
    "pulse_smg": 45,
    "assault_rifle": 50,
    "scatter_shotgun": 95,
    "sniper_rail": 200,
    "energy_weapon": 115,
    "plasma_cannon": 145,
    "cryo_carbine": 58,
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _avatar_label(name: str) -> str:
    clean = "".join(ch for ch in name.upper() if ch.isalnum())
    return (clean[:2] or "NV").ljust(2, "X")[:2]


@dataclass
class CoopPlayerCombatState:
    player_id: str
    display_name: str
    avatar_label: str
    is_host: bool
    connected: bool = True
    x: float = 240.0
    y: float = 800.0
    vx: float = 0.0
    vy: float = 0.0
    angle_rad: float = 0.0
    anim_state: str = "idle"
    hp: int = 100
    max_hp: int = 100
    is_dead: bool = False
    damage_dealt: int = 0
    kills: int = 0
    last_attack_ts: float = 0.0
    last_sync_ts: float | None = None
    abnormal_attack_strikes: int = 0
    chat_timestamps: list[float] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "playerId": self.player_id,
            "displayName": self.display_name,
            "avatarLabel": self.avatar_label,
            "isHost": self.is_host,
            "connected": self.connected,
            "x": round(self.x, 2),
            "y": round(self.y, 2),
            "vx": round(self.vx, 2),
            "vy": round(self.vy, 2),
            "angleRad": round(self.angle_rad, 4),
            "animState": self.anim_state,
            "hp": self.hp,
            "maxHp": self.max_hp,
            "isDead": self.is_dead,
            "damageDealt": self.damage_dealt,
            "kills": self.kills,
        }


@dataclass
class CoopEnemyState:
    enemy_id: str
    archetype: str
    is_boss: bool
    name: str
    x: float
    y: float
    hp: int
    max_hp: int
    defeated: bool = False
    damage_contributions: dict[str, int] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "enemyId": self.enemy_id,
            "archetype": self.archetype,
            "isBoss": self.is_boss,
            "name": self.name,
            "x": self.x,
            "y": self.y,
            "hp": self.hp,
            "maxHp": self.max_hp,
            "defeated": self.defeated,
        }


@dataclass
class CoopObjectiveState:
    id: str
    type: str
    label: str
    current: int
    target: int
    completed: bool = False

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type,
            "label": self.label,
            "current": self.current,
            "target": self.target,
            "completed": self.completed,
        }


def _build_initial_enemies_and_objectives(
    mission_id: str,
) -> tuple[list[CoopEnemyState], list[CoopObjectiveState], int]:
    boss_id = MISSION_EXPECTED_BOSS.get(mission_id)
    if boss_id is not None:
        boss_name = "THE WARDEN" if boss_id == "the_warden" else "PHANTOM ZERO"
        boss_hp = 1450 if boss_id == "the_warden" else 1750
        enemies = [
            CoopEnemyState(
                enemy_id=f"boss-{boss_id}",
                archetype=boss_id,
                is_boss=True,
                name=boss_name,
                x=1040.0,
                y=780.0,
                hp=boss_hp,
                max_hp=boss_hp,
            ),
            CoopEnemyState(
                enemy_id="coop-guard-1",
                archetype="cyber_soldier",
                is_boss=False,
                name="Cyber Soldier",
                x=920.0,
                y=680.0,
                hp=95,
                max_hp=95,
            ),
            CoopEnemyState(
                enemy_id="coop-guard-2",
                archetype="ranged_hunter",
                is_boss=False,
                name="Ranged Hunter",
                x=960.0,
                y=880.0,
                hp=82,
                max_hp=82,
            ),
        ]
        objectives = [
            CoopObjectiveState(
                id="obj-defeat-boss",
                type="defeat_boss",
                label=f"Neutralize {boss_name}",
                current=0,
                target=1,
            ),
            CoopObjectiveState(
                id="obj-eliminate-escort",
                type="eliminate",
                label="Neutralize Boss Escorts",
                current=0,
                target=2,
            ),
        ]
        return enemies, objectives, 1

    enemies = [
        CoopEnemyState(
            enemy_id="coop-e1",
            archetype="cyber_soldier",
            is_boss=False,
            name="Cyber Soldier",
            x=680.0,
            y=740.0,
            hp=95,
            max_hp=95,
        ),
        CoopEnemyState(
            enemy_id="coop-e2",
            archetype="assassin",
            is_boss=False,
            name="Cyber Assassin",
            x=820.0,
            y=830.0,
            hp=72,
            max_hp=72,
        ),
        CoopEnemyState(
            enemy_id="coop-e3",
            archetype="ranged_hunter",
            is_boss=False,
            name="Ranged Hunter",
            x=940.0,
            y=690.0,
            hp=82,
            max_hp=82,
        ),
        CoopEnemyState(
            enemy_id="coop-e4",
            archetype="heavy_guard",
            is_boss=False,
            name="Heavy Guard",
            x=1120.0,
            y=800.0,
            hp=245,
            max_hp=245,
        ),
        CoopEnemyState(
            enemy_id="coop-e5",
            archetype="elite_commander",
            is_boss=False,
            name="Elite Commander",
            x=1260.0,
            y=760.0,
            hp=195,
            max_hp=195,
        ),
    ]
    objectives = [
        CoopObjectiveState(
            id="obj-eliminate-units",
            type="eliminate",
            label="Eliminate Hostile Squad",
            current=0,
            target=5,
        ),
        CoopObjectiveState(
            id="obj-activate-relays",
            type="activate_points",
            label="Synchronize Veil Relays",
            current=0,
            target=2,
        ),
    ]
    return enemies, objectives, 2


class CoopMatchSession:
    """Server-authoritative cooperative combat, objective, chat, and reward session."""

    def __init__(
        self,
        session_id: str,
        room_id: str,
        mission_id: str,
        environment_id: str,
        players: list[dict[str, Any]],
    ) -> None:
        self.session_id = session_id
        self.room_id = room_id
        self.mission_id = mission_id
        self.environment_id = environment_id
        self.status = "active"
        self.started_at = _now_iso()
        self.completed_at: str | None = None

        enemies, objectives, total_waves = _build_initial_enemies_and_objectives(mission_id)
        self.wave_number = 1
        self.total_waves = total_waves
        self.enemies: dict[str, CoopEnemyState] = {e.enemy_id: e for e in enemies}
        self.objectives: list[CoopObjectiveState] = objectives
        self.completed_actions: set[str] = set()
        self.chat_history: list[dict[str, Any]] = []
        self.security_flags: list[dict[str, Any]] = []
        self.flags_count: int = 0
        self.players: dict[str, CoopPlayerCombatState] = {}

        for idx, p in enumerate(players):
            pid = str(p["playerId"])
            dname = str(p["displayName"])
            self.players[pid] = CoopPlayerCombatState(
                player_id=pid,
                display_name=dname,
                avatar_label=_avatar_label(dname),
                is_host=bool(p.get("isHost", False)),
                x=220.0 + idx * 44.0,
                y=780.0 + (idx % 2) * 40.0,
            )

    def to_snapshot(self) -> dict[str, Any]:
        return {
            "sessionId": self.session_id,
            "roomId": self.room_id,
            "missionId": self.mission_id,
            "environmentId": self.environment_id,
            "status": self.status,
            "waveNumber": self.wave_number,
            "totalWaves": self.total_waves,
            "players": [p.to_dict() for p in self.players.values()],
            "enemies": [e.to_dict() for e in self.enemies.values()],
            "objectives": [o.to_dict() for o in self.objectives],
            "chatHistory": list(self.chat_history),
            "startedAt": self.started_at,
        }

    def record_security_flag(
        self,
        *,
        player_id: str,
        event_type: str,
        severity: str,
        details: dict[str, Any],
    ) -> None:
        self.flags_count += 1
        self.security_flags.append(
            {
                "playerId": player_id,
                "eventType": event_type,
                "severity": severity,
                "details": details,
                "timestamp": _now_iso(),
            }
        )
        if len(self.security_flags) > 100:
            self.security_flags = self.security_flags[-100:]

    def mark_player_disconnected(self, player_id: str) -> None:
        p = self.players.get(player_id)
        if p is not None:
            p.connected = False
            p.vx = 0.0
            p.vy = 0.0
            p.anim_state = "idle"

    def update_player_state(
        self,
        player_id: str,
        payload: dict[str, Any],
    ) -> tuple[CoopPlayerCombatState, str | None]:
        player = self.players.get(player_id)
        if player is None:
            raise ValueError("NOT_IN_SESSION")

        x = float(payload["x"])
        y = float(payload["y"])
        vx = float(payload["vx"])
        vy = float(payload["vy"])
        angle_rad = float(payload["angleRad"])

        if not all(math.isfinite(val) for val in (x, y, vx, vy, angle_rad)):
            raise ValueError("INVALID_MOVEMENT_VECTOR")

        if x < -50.0 or x > 2850.0 or y < -50.0 or y > 1850.0:
            self.record_security_flag(
                player_id=player_id,
                event_type="INVALID_TELEPORTATION",
                severity="high",
                details={"reason": "out_of_bounds", "x": x, "y": y},
            )
            raise ValueError("INVALID_TELEPORTATION")

        now = time.monotonic()
        dist = math.hypot(x - player.x, y - player.y)
        if player.last_sync_ts is None:
            if dist > 750.0:
                self.record_security_flag(
                    player_id=player_id,
                    event_type="INVALID_TELEPORTATION",
                    severity="high",
                    details={"reason": "initial_spawn_jump", "distance": round(dist, 2)},
                )
                raise ValueError("INVALID_TELEPORTATION")
        else:
            dt = max(0.25, now - player.last_sync_ts)
            max_allowed = 550.0 * dt + 220.0
            if dist > max_allowed:
                self.record_security_flag(
                    player_id=player_id,
                    event_type="IMPOSSIBLE_MOVEMENT_SPEED",
                    severity="high",
                    details={
                        "distance": round(dist, 2),
                        "maxAllowed": round(max_allowed, 2),
                        "dtSeconds": round(dt, 3),
                    },
                )
                raise ValueError("IMPOSSIBLE_MOVEMENT_SPEED")

        if player.is_dead and dist > 25.0:
            self.record_security_flag(
                player_id=player_id,
                event_type="DEAD_PLAYER_MOVEMENT",
                severity="medium",
                details={"distance": round(dist, 2)},
            )
            raise ValueError("PLAYER_DOWNED")

        player.last_sync_ts = now
        player.x = max(0.0, min(2800.0, x))
        player.y = max(0.0, min(1800.0, y))
        player.vx = max(-550.0, min(550.0, vx))
        player.vy = max(-550.0, min(550.0, vy))
        player.angle_rad = angle_rad
        player.anim_state = "moving" if payload.get("animState") == "moving" else "idle"

        if isinstance(payload.get("maxHp"), (int, float)):
            player.max_hp = max(100, min(400, int(payload["maxHp"])))
        if isinstance(payload.get("hp"), (int, float)):
            next_hp = max(0, min(player.max_hp, int(payload["hp"])))
            if player.is_dead and next_hp > 0:
                self.record_security_flag(
                    player_id=player_id,
                    event_type="INVALID_HEALTH_STATE",
                    severity="high",
                    details={"attemptedHp": next_hp},
                )
                raise ValueError("INVALID_HEALTH_STATE")
            player.hp = next_hp
            player.is_dead = player.hp <= 0

        failure_reason: str | None = None
        connected_players = [p for p in self.players.values() if p.connected]
        if (
            self.status == "active"
            and connected_players
            and all(p.is_dead for p in connected_players)
        ):
            self.status = "failed"
            failure_reason = "All connected squad operatives suffered critical neural failure."

        return player, failure_reason

    def apply_attack(
        self,
        player_id: str,
        *,
        target_id: str,
        weapon_id: str,
        raw_damage: float,
    ) -> dict[str, Any]:
        if self.status != "active":
            raise ValueError("SESSION_NOT_ACTIVE")

        player = self.players.get(player_id)
        if player is None:
            raise ValueError("NOT_IN_SESSION")
        if player.is_dead:
            raise ValueError("PLAYER_DOWNED")

        now = time.monotonic()
        if now - player.last_attack_ts < ATTACK_MIN_INTERVAL_SEC:
            raise ValueError("ATTACK_RATE_LIMITED")
        player.last_attack_ts = now

        enemy = self.enemies.get(target_id)
        if enemy is None:
            raise ValueError("TARGET_NOT_FOUND")
        if enemy.defeated:
            raise ValueError("TARGET_ALREADY_DEFEATED")

        if weapon_id not in WEAPON_MAX_DAMAGE:
            self.record_security_flag(
                player_id=player_id,
                event_type="INVALID_WEAPON_USAGE",
                severity="high",
                details={"weaponId": weapon_id},
            )
            raise ValueError("INVALID_WEAPON_USAGE")

        if not math.isfinite(raw_damage) or raw_damage <= 0:
            self.record_security_flag(
                player_id=player_id,
                event_type="ABNORMAL_DAMAGE_VALUE",
                severity="medium",
                details={"weaponId": weapon_id, "rawDamage": raw_damage},
            )
            raise ValueError("INVALID_DAMAGE_VALUE")

        max_cap = WEAPON_MAX_DAMAGE[weapon_id]
        if raw_damage > max_cap * 1.5:
            player.abnormal_attack_strikes += 1
            self.record_security_flag(
                player_id=player_id,
                event_type="ABNORMAL_DAMAGE_VALUE",
                severity="high",
                details={
                    "weaponId": weapon_id,
                    "rawDamage": raw_damage,
                    "maxCap": max_cap,
                    "strikes": player.abnormal_attack_strikes,
                },
            )
            if player.abnormal_attack_strikes >= 3:
                raise ValueError("ABNORMAL_DAMAGE_REJECTED")

        validated_damage = max(1, min(max_cap, int(round(raw_damage))))
        applied = min(enemy.hp, validated_damage)

        enemy.hp -= applied
        enemy.damage_contributions[player_id] = (
            enemy.damage_contributions.get(player_id, 0) + applied
        )
        player.damage_dealt += applied

        objective_changed = False
        if enemy.hp <= 0:
            enemy.hp = 0
            enemy.defeated = True
            player.kills += 1

            obj_type = "defeat_boss" if enemy.is_boss else "eliminate"
            for obj in self.objectives:
                if obj.type == obj_type and not obj.completed:
                    obj.current = min(obj.target, obj.current + 1)
                    obj.completed = obj.current >= obj.target
                    objective_changed = True

        completion_payload = self._evaluate_completion()
        return {
            "enemy": enemy.to_dict(),
            "attackerPlayerId": player_id,
            "damageApplied": applied,
            "attackerStats": {
                "playerId": player_id,
                "damageDealt": player.damage_dealt,
                "kills": player.kills,
            },
            "objectiveChanged": objective_changed,
            "completionPayload": completion_payload,
        }

    def apply_objective_action(
        self,
        player_id: str,
        *,
        action_type: str,
        target_id: str,
    ) -> dict[str, Any]:
        if self.status != "active":
            raise ValueError("SESSION_NOT_ACTIVE")
        player = self.players.get(player_id)
        if player is None:
            raise ValueError("NOT_IN_SESSION")
        if player.is_dead:
            raise ValueError("PLAYER_DOWNED")

        action_key = f"{action_type}:{target_id}"
        if action_key in self.completed_actions:
            raise ValueError("DUPLICATE_OBJECTIVE_ACTION")

        type_map = {
            "collect_item": "collect_items",
            "activate_point": "activate_points",
            "reach_zone": "reach_location",
        }
        mapped_type = type_map.get(action_type)
        if not mapped_type:
            raise ValueError("INVALID_OBJECTIVE_ACTION")

        matched_obj = next(
            (obj for obj in self.objectives if obj.type == mapped_type and not obj.completed),
            None,
        )
        if matched_obj is None:
            raise ValueError("OBJECTIVE_ALREADY_COMPLETED")

        self.completed_actions.add(action_key)
        matched_obj.current = min(matched_obj.target, matched_obj.current + 1)
        matched_obj.completed = matched_obj.current >= matched_obj.target
        completion_payload = self._evaluate_completion()
        return {
            "objectives": [o.to_dict() for o in self.objectives],
            "notification": f"{player.display_name} updated: {matched_obj.label}",
            "completionPayload": completion_payload,
        }

    def add_chat_message(self, player_id: str, raw_text: str) -> dict[str, Any]:
        player = self.players.get(player_id)
        if player is None:
            raise ValueError("NOT_IN_SESSION")

        cleaned = re.sub(r"[\x00-\x1f\x7f]", "", raw_text).strip()
        if not cleaned or len(cleaned) > CHAT_MAX_LENGTH:
            raise ValueError("INVALID_CHAT_MESSAGE")

        now = time.monotonic()
        cutoff = now - CHAT_WINDOW_SECONDS
        player.chat_timestamps = [ts for ts in player.chat_timestamps if ts > cutoff]
        if len(player.chat_timestamps) >= CHAT_MAX_BURST:
            raise ValueError("CHAT_RATE_LIMITED")
        player.chat_timestamps.append(now)

        safe_text = html.escape(cleaned, quote=True)
        msg = {
            "messageId": f"msg-{uuid4().hex[:8]}",
            "playerId": player_id,
            "displayName": player.display_name,
            "text": safe_text,
            "timestamp": _now_iso(),
        }
        self.chat_history.append(msg)
        if len(self.chat_history) > CHAT_MAX_HISTORY:
            self.chat_history = self.chat_history[-CHAT_MAX_HISTORY:]
        return msg

    def _evaluate_completion(self) -> dict[str, Any] | None:
        if self.status != "active" or not all(obj.completed for obj in self.objectives):
            return None

        self.status = "completed"
        self.completed_at = _now_iso()

        boss_enemy = next((e for e in self.enemies.values() if e.is_boss and e.defeated), None)
        boss_id = MISSION_EXPECTED_BOSS.get(self.mission_id) if boss_enemy else None
        boss_credit_bonus = BOSS_FIRST_CLEAR_CREDITS.get(boss_id, 0) if boss_id else 0

        total_team_damage = max(1, sum(p.damage_dealt for p in self.players.values()))
        total_team_kills = sum(p.kills for p in self.players.values())
        base_mission_xp = 450 if boss_id else 260

        rewards: list[dict[str, Any]] = []
        for pid, p in self.players.items():
            dmg_ratio = p.damage_dealt / total_team_damage
            boss_contributed = bool(
                boss_enemy and boss_enemy.damage_contributions.get(pid, 0) > 0
            )
            boss_xp = 220 if boss_contributed else 0
            xp_earned = base_mission_xp + p.kills * 35 + round(dmg_ratio * 150) + boss_xp
            credits_earned = 90 + p.kills * 15 + (boss_credit_bonus if boss_contributed else 0)
            rewards.append(
                {
                    "playerId": pid,
                    "displayName": p.display_name,
                    "xpEarned": xp_earned,
                    "creditsEarned": credits_earned,
                    "damageDealt": p.damage_dealt,
                    "eliminations": p.kills,
                    "bossContributed": boss_contributed,
                    "rewardClaimId": f"coop:{self.session_id}:{pid}",
                }
            )

        return {
            "sessionId": self.session_id,
            "roomId": self.room_id,
            "missionId": self.mission_id,
            "bossDefeatedId": boss_id,
            "totalTeamEliminations": total_team_kills,
            "individualRewards": rewards,
            "completedAt": self.completed_at,
        }
