from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_bearer_token_claims, get_db
from app.core.rate_limit import enforce_rate_limit
from app.schemas.achievements import (
    AchievementClaimRequestSchema,
    AchievementClaimResponseSchema,
    PlayerAchievementsResponseSchema,
)
from app.services.achievement_service import claim_achievement_rewards, get_player_achievements

router = APIRouter(prefix="/achievements", tags=["achievements"])


@router.get(
    "",
    response_model=PlayerAchievementsResponseSchema,
    summary="Retrieve authenticated player achievements and progress",
)
def read_player_achievements(
    category: str | None = Query(default=None, max_length=32),
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> PlayerAchievementsResponseSchema:
    return get_player_achievements(
        session=db,
        profile_key=str(claims["sub"]),
        category=category,
    )


@router.post(
    "/claim",
    response_model=AchievementClaimResponseSchema,
    summary="Claim XP rewards for server-unlocked achievements",
)
def claim_unlocked_achievements(
    payload: AchievementClaimRequestSchema = Body(default_factory=AchievementClaimRequestSchema),
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> AchievementClaimResponseSchema:
    return claim_achievement_rewards(
        session=db,
        profile_key=str(claims["sub"]),
        achievement_id=payload.achievement_id,
    )
