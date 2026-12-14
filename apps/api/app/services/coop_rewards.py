from __future__ import annotations

from typing import Any

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.repositories.progression_repository import ProgressionRepository
from app.schemas.multiplayer import CoopClaimRewardResponseSchema
from app.services.achievement_service import evaluate_player_achievements
from app.services.anti_cheat_service import (
    ensure_user_not_restricted,
    record_match_audit,
    record_security_event,
)
from app.services.level_math import compute_level_progress
from app.services.multiplayer_service import MultiplayerHub
from app.services.ranking_service import settle_verified_match_rating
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
    ensure_user_not_restricted(session, profile_key)
    receipt = hub.get_completed_receipt(session_id=session_id, player_id=profile_key)
    if receipt is None:
        record_security_event(
            session,
            profile_key=profile_key,
            event_type="FORGED_MISSION_COMPLETION",
            details={"sessionId": session_id, "reason": "missing_server_receipt"},
            action_taken="rejected",
        )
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
        record_security_event(
            session,
            profile_key=profile_key,
            event_type="DUPLICATE_REWARD_REQUEST",
            details={"sessionId": session_id, "claimKey": claim_key},
            action_taken="idempotent_ignored",
            apply_auto_restriction=False,
        )
        return CoopClaimRewardResponseSchema(
            sessionId=session_id,
            claimed=False,
            xpEarned=int(receipt["xpEarned"]),
            creditsEarned=int(receipt["creditsEarned"]),
            newTotalXp=int(record.total_xp),
            newLevel=int(record.level),
            multiplayerVictories=int(record.multiplayer_victories or 0),
        )

    audit_info = hub.get_session_audit(session_id)
    if audit_info is not None:
        record_match_audit(
            session,
            session_id=session_id,
            room_id=str(audit_info["roomId"]),
            mission_id=str(audit_info["missionId"]),
            environment_id=str(audit_info["environmentId"]),
            match_status=str(audit_info["status"]),
            total_team_eliminations=int(audit_info["totalTeamEliminations"]),
            boss_defeated_id=audit_info.get("bossDefeatedId"),
            flags_count=int(audit_info.get("flagsCount", 0)),
            participant_summary=list(audit_info.get("participantSummary", [])),
            security_flags=list(audit_info.get("securityFlags", [])),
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
    settle_verified_match_rating(
        session,
        session_id=session_id,
        profile_key=profile_key,
        mission_id=mission_id,
        outcome="win",
        damage_dealt=int(receipt.get("damageDealt", 0)),
        eliminations=eliminations,
        boss_contributed=bool(receipt.get("bossContributed", False)),
    )
    return CoopClaimRewardResponseSchema(
        sessionId=session_id,
        claimed=True,
        xpEarned=xp_earned,
        creditsEarned=credits_earned,
        newTotalXp=int(saved.total_xp),
        newLevel=int(saved.level),
        multiplayerVictories=int(saved.multiplayer_victories or 0),
    )
