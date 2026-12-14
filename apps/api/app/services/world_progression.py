from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import status

from app.core.exceptions import AppError
from app.models.progression import PlayerProgression

ALL_ENVIRONMENT_IDS: tuple[str, ...] = (
    "neon_city",
    "underground_sector",
    "industrial_zone",
    "cyber_research",
    "rooftop_district",
)

MISSION_TO_ENVIRONMENT: dict[str, str] = {
    "mission-01-signal-breach": "neon_city",
    "mission-02-veil-lockdown": "neon_city",
    "mission-03-sublevel-tap": "underground_sector",
    "mission-04-coolant-purge": "underground_sector",
    "mission-05-foundry-override": "industrial_zone",
    "mission-06-scrap-recovery": "industrial_zone",
    "mission-07-lab-extraction": "cyber_research",
    "mission-08-sentinel-audit": "cyber_research",
    "mission-09-last-signal": "rooftop_district",
    "mission-10-skybridge-defense": "rooftop_district",
    "mission-11-warden-citadel": "neon_city",
    "mission-12-phantom-zenith": "rooftop_district",
}

BOSS_FIRST_CLEAR_CREDITS: dict[str, int] = {
    "the_warden": 180,
    "phantom_zero": 260,
}

MISSION_EXPECTED_BOSS: dict[str, str] = {
    "mission-11-warden-citadel": "the_warden",
    "mission-12-phantom-zenith": "phantom_zero",
}


def ensure_world_initialized(record: PlayerProgression) -> None:
    envs = [e for e in (record.unlocked_environment_ids or []) if e in ALL_ENVIRONMENT_IDS]
    if "neon_city" not in envs:
        envs.insert(0, "neon_city")
    record.unlocked_environment_ids = envs

    missions = [m for m in (record.unlocked_mission_ids or []) if isinstance(m, str) and m]
    if "mission-01-signal-breach" not in missions:
        missions.insert(0, "mission-01-signal-breach")
    record.unlocked_mission_ids = missions

    if not record.current_environment_id or record.current_environment_id not in envs:
        record.current_environment_id = "neon_city"

    if not isinstance(record.mission_results, dict):
        record.mission_results = {}

    bosses = [b for b in (record.defeated_boss_ids or []) if b in BOSS_FIRST_CLEAR_CREDITS]
    record.defeated_boss_ids = bosses


def evaluate_world_unlocks(record: PlayerProgression) -> None:
    ensure_world_initialized(record)
    completed = set(record.completed_mission_ids or [])
    level = int(record.level or 1)

    env_rules: dict[str, bool] = {
        "neon_city": True,
        "underground_sector": "mission-01-signal-breach" in completed or level >= 2,
        "industrial_zone": "mission-03-sublevel-tap" in completed or level >= 3,
        "cyber_research": "mission-05-foundry-override" in completed or level >= 4,
        "rooftop_district": (
            ("mission-07-lab-extraction" in completed and level >= 4)
            or len(completed) >= 5
        ),
    }

    envs = list(record.unlocked_environment_ids or [])
    for env_id in ALL_ENVIRONMENT_IDS:
        if env_id not in envs and env_rules.get(env_id, False):
            envs.append(env_id)
    record.unlocked_environment_ids = envs

    env_set = set(envs)
    mission_rules: dict[str, bool] = {
        "mission-01-signal-breach": True,
        "mission-02-veil-lockdown": "mission-01-signal-breach" in completed,
        "mission-03-sublevel-tap": "underground_sector" in env_set,
        "mission-04-coolant-purge": "underground_sector" in env_set,
        "mission-05-foundry-override": "industrial_zone" in env_set,
        "mission-06-scrap-recovery": "industrial_zone" in env_set,
        "mission-07-lab-extraction": "cyber_research" in env_set,
        "mission-08-sentinel-audit": "cyber_research" in env_set,
        "mission-09-last-signal": "rooftop_district" in env_set,
        "mission-10-skybridge-defense": "rooftop_district" in env_set,
        "mission-11-warden-citadel": "mission-01-signal-breach" in completed or level >= 2,
        "mission-12-phantom-zenith": "rooftop_district" in env_set,
    }

    unlocked_missions = list(record.unlocked_mission_ids or [])
    for mission_id in MISSION_TO_ENVIRONMENT:
        if mission_id not in unlocked_missions and mission_rules.get(mission_id, False):
            unlocked_missions.append(mission_id)
    record.unlocked_mission_ids = unlocked_missions


def validate_mission_completion_access(record: PlayerProgression, mission_id: str) -> None:
    ensure_world_initialized(record)
    evaluate_world_unlocks(record)
    if mission_id in MISSION_TO_ENVIRONMENT and mission_id not in set(
        record.unlocked_mission_ids or []
    ):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="MISSION_LOCKED",
            message=f"Mission '{mission_id}' is currently locked.",
        )


def record_mission_result(
    record: PlayerProgression,
    mission_id: str,
    xp_earned: int,
    enemies_eliminated: int,
) -> None:
    results: dict[str, dict[str, Any]] = {
        k: dict(v) for k, v in (record.mission_results or {}).items() if isinstance(v, dict)
    }
    prev = results.get(mission_id, {})
    results[mission_id] = {
        "completions": int(prev.get("completions", 0)) + 1,
        "best_xp": max(int(prev.get("best_xp", 0)), int(xp_earned)),
        "best_eliminations": max(int(prev.get("best_eliminations", 0)), int(enemies_eliminated)),
        "last_completed_at": datetime.now(timezone.utc).isoformat(),
    }
    record.mission_results = results


def record_boss_defeat(
    record: PlayerProgression,
    mission_id: str,
    boss_id: str | None,
) -> int:
    """Validate and persist a boss defeat, returning extra Weapon Credits for first clear."""
    if not boss_id:
        return 0
    if boss_id not in BOSS_FIRST_CLEAR_CREDITS:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_BOSS_ID",
            message=f"Unknown boss id '{boss_id}'.",
        )
    expected_boss = MISSION_EXPECTED_BOSS.get(mission_id)
    if expected_boss != boss_id:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="BOSS_MISSION_MISMATCH",
            message=f"Boss '{boss_id}' cannot be claimed from mission '{mission_id}'.",
        )
    defeated = list(record.defeated_boss_ids or [])
    if boss_id in defeated:
        return 0
    defeated.append(boss_id)
    record.defeated_boss_ids = defeated
    return BOSS_FIRST_CLEAR_CREDITS[boss_id]


def select_world_target(
    record: PlayerProgression,
    environment_id: str,
    mission_id: str,
) -> None:
    ensure_world_initialized(record)
    evaluate_world_unlocks(record)

    if environment_id not in ALL_ENVIRONMENT_IDS:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_ENVIRONMENT_ID",
            message=f"Unknown environment id '{environment_id}'.",
        )
    if environment_id not in set(record.unlocked_environment_ids or []):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="ENVIRONMENT_LOCKED",
            message=f"Environment '{environment_id}' must be unlocked first.",
        )
    if mission_id not in MISSION_TO_ENVIRONMENT:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_MISSION_ID",
            message=f"Unknown mission id '{mission_id}'.",
        )
    if MISSION_TO_ENVIRONMENT[mission_id] != environment_id:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="MISSION_ENVIRONMENT_MISMATCH",
            message=f"Mission '{mission_id}' does not belong to '{environment_id}'.",
        )
    if mission_id not in set(record.unlocked_mission_ids or []):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="MISSION_LOCKED",
            message=f"Mission '{mission_id}' is currently locked.",
        )

    record.current_environment_id = environment_id
    record.current_mission_id = mission_id
