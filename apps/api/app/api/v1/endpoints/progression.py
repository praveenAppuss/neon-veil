from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.progression import MissionCompletionRequest, ProgressionResponse
from app.services.progression_service import (
    get_player_progression,
    record_mission_completion,
)

router = APIRouter(prefix="/progression", tags=["progression"])


@router.get("", response_model=ProgressionResponse, summary="Fetch saved player progression")
def read_progression(db: Session = Depends(get_db)) -> ProgressionResponse:
    return get_player_progression(db)


@router.post(
    "/mission-complete",
    response_model=ProgressionResponse,
    summary="Persist completed mission rewards and XP",
)
def complete_mission(
    payload: MissionCompletionRequest,
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return record_mission_completion(db, payload)
