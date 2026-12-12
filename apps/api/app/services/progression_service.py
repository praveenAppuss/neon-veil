from __future__ import annotations

from sqlalchemy.orm import Session

from app.models.progression import PlayerProgression
from app.repositories.progression_repository import ProgressionRepository
from app.schemas.progression import MissionCompletionRequest, ProgressionResponse

DEFAULT_PROFILE_KEY = "default-runner"


def compute_level_from_xp(total_xp: int) -> int:
    return max(1, (max(0, total_xp) // 300) + 1)


def _to_response(record: PlayerProgression) -> ProgressionResponse:
    return ProgressionResponse(
        total_xp=record.total_xp,
        level=record.level,
        completed_mission_ids=list(record.completed_mission_ids or []),
        current_mission_id=record.current_mission_id,
        missions_completed_count=record.missions_completed_count,
        total_eliminations=record.total_eliminations,
    )


def get_player_progression(
    session: Session,
    profile_key: str = DEFAULT_PROFILE_KEY,
) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)
    return _to_response(record)


def record_mission_completion(
    session: Session,
    payload: MissionCompletionRequest,
    profile_key: str = DEFAULT_PROFILE_KEY,
) -> ProgressionResponse:
    repo = ProgressionRepository(session)
    record = repo.get_or_create(profile_key)

    record.total_xp += payload.xp_earned
    record.level = compute_level_from_xp(record.total_xp)
    record.missions_completed_count += 1
    record.total_eliminations += payload.enemies_eliminated

    completed = list(record.completed_mission_ids or [])
    if payload.mission_id not in completed:
        completed.append(payload.mission_id)
    record.completed_mission_ids = completed

    if payload.next_mission_id:
        record.current_mission_id = payload.next_mission_id
    else:
        record.current_mission_id = payload.mission_id

    saved = repo.save(record)
    return _to_response(saved)
