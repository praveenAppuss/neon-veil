from __future__ import annotations

from dataclasses import dataclass

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.progression import PlayerProgression
from app.repositories.progression_repository import DEFAULT_SKILL_LEVELS, ProgressionRepository
from app.schemas.achievements import PlayerAchievementItemSchema
from app.schemas.progression import (
    EquipWeaponRequest,
    MissionCompletionRequest,
    MissionResultResponse,
    PlayerAttributesResponse,
    ProgressionResponse,
    PurchaseUpgradeRequest,
    PurchaseWeaponUpgradeRequest,
    SelectWorldRequest,
    WeaponUnlockRecordResponse,
)
from app.services.achievement_service import evaluate_player_achievements
from app.services.anti_cheat_service import ensure_user_not_restricted, record_security_event
from app.services.level_math import LevelProgress, calculate_xp_required_for_level, compute_level_progress
from app.services.weapon_inventory import (
    ensure_inventory_initialized,
    equip_weapon_slot,
    evaluate_weapon_unlocks,
    normalize_weapon_upgrades,
    purchase_weapon_upgrade_for_record,
)
from app.services.world_progression import (
    MISSION_EXPECTED_BOSS,
    MISSION_TO_ENVIRONMENT,
    ensure_world_initialized,
    evaluate_world_unlocks,
    record_boss_defeat,
    record_mission_result,
    select_world_target,
    validate_mission_completion_access,
)

MAX_SKILL_LEVEL = 5
MAX_CLAIM_HISTORY = 200
MAX_SOLO_MISSION_XP = 5000
MAX_SOLO_BOSS_MISSION_XP = 6500
MAX_SOLO_MISSION_KILLS = 250
VALID_SKILL_IDS = tuple(DEFAULT_SKILL_LEVELS.keys())


def get_skill_upgrade_cost(current_rank: int) -> int | None:
    if current_rank >= MAX_SKILL_LEVEL:
        return None
    return 2 if current_rank >= 3 else 1


def normalize_skill_levels(raw: dict[str, int] | None) -> dict[str, int]:
    normalized = dict(DEFAULT_SKILL_LEVELS)
    if not raw:
        return normalized
    for skill_id in VALID_SKILL_IDS:
        val = raw.get(skill_id, 0)
        if isinstance(val, int):
            normalized[skill_id] = max(0, min(MAX_SKILL_LEVEL, val))
    return normalized


def compute_player_attributes(skill_levels: dict[str, int]) -> PlayerAttributesResponse:
    s = normalize_skill_levels(skill_levels)
    return PlayerAttributesResponse(
        max_health=100 + s["health_boost"] * 20,
        move_speed_multiplier=round(1.0 + s["tactical_speed"] * 0.08, 4),
        damage_multiplier=round(1.0 + s["combat_damage"] * 0.10, 4),
        reload_duration_multiplier=round(max(0.45, 1.0 - s["advanced_reload"] * 0.10), 4),
        crit_chance=round(min(0.45, s["critical_strike"] * 0.06), 4),
        crit_multiplier=1.75,
        armor_reduction=round(min(0.40, s["defensive_armor"] * 0.06), 4),
    )


def _to_response(
    record: PlayerProgression,
    newly_unlocked_achievements: list[PlayerAchievementItemSchema] | None = None,
) -> ProgressionResponse:
    ensure_inventory_initialized(record)
    ensure_world_initialized(record)
    lvl = compute_level_progress(record.total_xp)
    skills = normalize_skill_levels(record.skill_levels)
    unlock_history = [
        WeaponUnlockRecordResponse(
            weapon_id=str(item["weapon_id"]),
            unlocked_at=str(item["unlocked_at"]),
            source=str(item["source"]),
        )
        for item in (record.weapon_unlock_history or [])
        if isinstance(item, dict) and "weapon_id" in item
    ]
    mission_results = {
        mid: MissionResultResponse(
            completions=int(info.get("completions", 0)),
            best_xp=int(info.get("best_xp", 0)),
            best_eliminations=int(info.get("best_eliminations", 0)),
            last_completed_at=str(info.get("last_completed_at", "")),
        )
        for mid, info in (record.mission_results or {}).items()
        if isinstance(info, dict)
    }
    return ProgressionResponse(
        total_xp=record.total_xp,
        level=lvl.level,
        current_level_xp=lvl.current_level_xp,
        xp_for_next_level=lvl.xp_for_next_level,
        upgrade_points=record.upgrade_points,
        skill_levels=skills,
        attributes=compute_player_attributes(skills),
        completed_mission_ids=list(record.completed_mission_ids or []),
        current_mission_id=record.current_mission_id,
        missions_completed_count=record.missions_completed_count,
        total_eliminations=record.total_eliminations,
        weapon_credits=int(record.weapon_credits or 0),
        owned_weapon_ids=list(record.owned_weapon_ids or []),
        equipped_loadout=list(record.equipped_loadout or []),
        weapon_upgrades=normalize_weapon_upgrades(record.weapon_upgrades),
        weapon_unlock_history=unlock_history,
        current_environment_id=record.current_environment_id or "neon_city",
        unlocked_environment_ids=list(record.unlocked_environment_ids or ["neon_city"]),
        unlocked_mission_ids=list(record.unlocked_mission_ids or ["mission-01-signal-breach"]),
        mission_results=mission_results,
        defeated_boss_ids=list(record.defeated_boss_ids or []),
        newly_unlocked_achievements=newly_unlocked_achievements or [],
    )


def get_player_progression(session: Session, profile_key: str) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    unlocked = evaluate_player_achievements(session, record)
    saved = repo.save(record) if unlocked else record
    return _to_response(saved, newly_unlocked_achievements=unlocked)


def record_mission_completion(
    session: Session,
    payload: MissionCompletionRequest,
    profile_key: str,
) -> ProgressionResponse:
    ensure_user_not_restricted(session, profile_key)
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)

    processed_claims = list(record.processed_reward_ids or [])
    # Idempotency guard: prevent duplicate mission reward processing and audit duplicates.
    if payload.reward_claim_id in processed_claims:
        record_security_event(
            session,
            profile_key=profile_key,
            event_type="DUPLICATE_REWARD_REQUEST",
            details={
                "missionId": payload.mission_id,
                "rewardClaimId": payload.reward_claim_id,
            },
            action_taken="idempotent_ignored",
            apply_auto_restriction=False,
        )
        return _to_response(record)

    validate_mission_completion_access(record, payload.mission_id)

    expected_boss = MISSION_EXPECTED_BOSS.get(payload.mission_id)
    max_allowed_xp = (
        MAX_SOLO_BOSS_MISSION_XP if expected_boss is not None else MAX_SOLO_MISSION_XP
    )
    if payload.xp_earned > max_allowed_xp or payload.enemies_eliminated > MAX_SOLO_MISSION_KILLS:
        record_security_event(
            session,
            profile_key=profile_key,
            event_type="FORGED_MISSION_COMPLETION",
            details={
                "missionId": payload.mission_id,
                "xpEarned": payload.xp_earned,
                "enemiesEliminated": payload.enemies_eliminated,
                "maxAllowedXp": max_allowed_xp,
            },
            action_taken="rejected",
        )
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="ABNORMAL_MISSION_REWARDS",
            message="Mission rewards exceed authoritative mission bounds.",
        )

    processed_claims.append(payload.reward_claim_id)
    if len(processed_claims) > MAX_CLAIM_HISTORY:
        processed_claims = processed_claims[-MAX_CLAIM_HISTORY:]
    record.processed_reward_ids = processed_claims

    previous_level = compute_level_progress(record.total_xp).level
    record.total_xp += payload.xp_earned
    new_level = compute_level_progress(record.total_xp).level

    record.level = new_level
    if new_level > previous_level:
        record.upgrade_points += new_level - previous_level

    record.missions_completed_count += 1
    record.total_eliminations += payload.enemies_eliminated
    try:
        boss_credit_bonus = record_boss_defeat(record, payload.mission_id, payload.boss_defeated_id)
    except AppError as exc:
        if exc.code == "BOSS_MISSION_MISMATCH":
            session.rollback()
            record_security_event(
                session,
                profile_key=profile_key,
                event_type="FORGED_MISSION_COMPLETION",
                details={
                    "missionId": payload.mission_id,
                    "bossDefeatedId": payload.boss_defeated_id,
                },
                action_taken="rejected",
            )
        raise
    credits_earned = 90 + payload.enemies_eliminated * 15 + boss_credit_bonus
    record.weapon_credits = int(record.weapon_credits or 0) + credits_earned

    completed = list(record.completed_mission_ids or [])
    if payload.mission_id not in completed:
        completed.append(payload.mission_id)
    record.completed_mission_ids = completed

    record_mission_result(
        record,
        mission_id=payload.mission_id,
        xp_earned=payload.xp_earned,
        enemies_eliminated=payload.enemies_eliminated,
    )
    evaluate_world_unlocks(record)

    if payload.next_mission_id:
        record.current_mission_id = payload.next_mission_id
        if payload.next_mission_id in MISSION_TO_ENVIRONMENT:
            record.current_environment_id = MISSION_TO_ENVIRONMENT[payload.next_mission_id]
    else:
        record.current_mission_id = payload.mission_id

    evaluate_weapon_unlocks(record, source=f"Mission: {payload.mission_id}")
    unlocked_achievements = evaluate_player_achievements(session, record)

    saved = repo.save(record)
    return _to_response(saved, newly_unlocked_achievements=unlocked_achievements)


def purchase_skill_upgrade(
    session: Session,
    payload: PurchaseUpgradeRequest,
    profile_key: str,
) -> ProgressionResponse:
    if payload.skill_id not in VALID_SKILL_IDS:
        raise AppError(
            message=f"Unknown skill identifier '{payload.skill_id}'.",
            code="INVALID_SKILL_ID",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    skills = normalize_skill_levels(record.skill_levels)
    current_rank = skills[payload.skill_id]

    cost = get_skill_upgrade_cost(current_rank)
    if cost is None:
        raise AppError(
            message=f"Skill '{payload.skill_id}' is already at maximum level.",
            code="MAX_SKILL_LEVEL_REACHED",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if record.upgrade_points < cost:
        raise AppError(
            message="Insufficient upgrade points for this skill rank.",
            code="INSUFFICIENT_UPGRADE_POINTS",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    record.upgrade_points -= cost
    skills[payload.skill_id] = current_rank + 1
    record.skill_levels = skills
    unlocked_achievements = evaluate_player_achievements(session, record)

    saved = repo.save(record)
    return _to_response(saved, newly_unlocked_achievements=unlocked_achievements)


def equip_weapon(
    session: Session,
    payload: EquipWeaponRequest,
    profile_key: str,
) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    equip_weapon_slot(record, payload.weapon_id, payload.slot_index)
    saved = repo.save(record)
    return _to_response(saved)


def purchase_weapon_upgrade(
    session: Session,
    payload: PurchaseWeaponUpgradeRequest,
    profile_key: str,
) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    applied = purchase_weapon_upgrade_for_record(
        record,
        weapon_id=payload.weapon_id,
        stat_id=payload.stat_id,
        transaction_id=payload.transaction_id,
    )
    unlocked_achievements = (
        evaluate_player_achievements(session, record) if applied else []
    )
    saved = repo.save(record) if applied else record
    return _to_response(saved, newly_unlocked_achievements=unlocked_achievements)


def select_world(
    session: Session,
    payload: SelectWorldRequest,
    profile_key: str,
) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    select_world_target(
        record,
        environment_id=payload.environment_id,
        mission_id=payload.mission_id,
    )
    unlocked_achievements = evaluate_player_achievements(session, record)
    saved = repo.save(record)
    return _to_response(saved, newly_unlocked_achievements=unlocked_achievements)
