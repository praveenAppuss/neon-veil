from __future__ import annotations

from typing import Any

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories.progression_repository import ProgressionRepository
from app.schemas.multiplayer import CoopClaimRewardResponseSchema
from app.services.achievement_service import evaluate_player_achievements
from app.services.level_math import compute_level_progress
from app.services.multiplayer_service import MultiplayerHub
from app.services.weapon_inventory import evaluate_weapon_unlocks
from app.services.world_progression import evaluate_world_unlocks, record_boss_defeat, record_mission_result


def claim_coop_session_reward(
    session: Session,
    hub: MultiplayerHub,
    profile_key: str,
    session_id: str,
) -> CoopClaimRewardResponseSchema:
    """
    Validates a server-recorded cooperative match receipt and grants individual XP,
    credits, eliminations, boss clears, and Team Player achievement progress once.
    """
    receipt = hub.get_completed_receipt(session_id=session_id, player_id=profile_key)
    if receipt is None:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="COOP_REWARD_NOT_FOUND",
            message="No verified cooperative reward receipt exists for this session.",
        )

    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    claim_key = f"coop:{session_id}"
    processed_claims = list(record.processed_reward_ids or [])

    if claim_key in processed_claims:
        return CoopClaimRewardResponseSchema(
            sessionId=session_id,
            claimed=False,
            xpEarned=int(receipt["xpEarned"]),
            creditsEarned=int(receipt["creditsEarned"]),
            newTotalXp=int(record.total_xp),
            newLevel=int(record.level),
            multiplayerVictories=int(record.multiplayer_victories or 0),
        )

    processed_claims.append(claim_key)
    record.processed_reward_ids = processed_claims[-200:]

    xp_earned = int(receipt["xpEarned"])
    credits_earned = int(receipt["creditsEarned"])
    eliminations = int(receipt["eliminations"])
    mission_id = str(receipt["missionId"])
    boss_defeated_id: str | None = receipt.get("bossDefeatedId")

    prev_lvl = compute_level_progress(record.total_xp).level
    record.total_xp += xp_earned
    new_lvl = compute_level_progress(record.total_xp).level
    record.level = new_lvl
    if new_lvl > prev_lvl:
        record.upgrade_points += new_lvl - prev_lvl

    record.missions_completed_count += 1
    record.total_eliminations += eliminations
    record.multiplayer_victories = int(record.multiplayer_victories or 0) + 1
    record.weapon_credits = int(record.weapon_credits or 0) + credits_earned

    completed = list(record.completed_mission_ids or [])
    if mission_id not in completed:
        completed.append(mission_id)
    record.completed_mission_ids = completed

    if boss_defeated_id:
        record_boss_defeat(record, mission_id, boss_defeated_id)

    record_mission_result(
        record,
        mission_id=mission_id,
        xp_earned=xp_earned,
        enemies_eliminated=eliminations,
    )
    evaluate_world_unlocks(record)
    evaluate_weapon_unlocks(record, source=f"Co-op Session: {mission_id}")
    evaluate_player_achievements(session, record)

    saved = repo.save(record)
    return CoopClaimRewardResponseSchema(
        sessionId=session_id,
        claimed=True,
        xpEarned=xp_earned,
        creditsEarned=credits_earned,
        newTotalXp=int(saved.total_xp),
        newLevel=int(saved.level),
        multiplayerVictories=int(saved.multiplayer_victories or 0),
    )
