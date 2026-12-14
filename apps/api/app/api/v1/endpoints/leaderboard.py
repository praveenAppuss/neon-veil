from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_bearer_token_claims, get_optional_bearer_token_claims
from app.schemas.achievements import LeaderboardResponseSchema
from app.schemas.ranking import PlayerCompetitiveSummarySchema
from app.services.leaderboard_service import get_global_leaderboard
from app.services.ranking_service import get_player_competitive_summary

router = APIRouter(prefix="/leaderboard", tags=["leaderboard"])


@router.get(
    "",
    response_model=LeaderboardResponseSchema,
    summary="Retrieve paginated global rankings for a leaderboard category",
)
def read_global_leaderboard(
    category: str = Query(default="total_xp", max_length=32),
    page: int = Query(default=1, ge=1, le=500),
    page_size: int = Query(default=10, ge=1, le=50),
    tier: str | None = Query(default=None, max_length=32),
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] | None = Depends(get_optional_bearer_token_claims),
    db: Session = Depends(get_db),
) -> LeaderboardResponseSchema:
    profile_key = str(claims["sub"]) if claims and claims.get("sub") else None
    return get_global_leaderboard(
        session=db,
        category=category,
        page=page,
        page_size=page_size,
        current_profile_key=profile_key,
        tier_filter=tier,
    )


@router.get(
    "/competitive/me",
    response_model=PlayerCompetitiveSummarySchema,
    summary="Retrieve authenticated operative seasonal rating, tier, and ranked match history",
)
def read_my_competitive_standing(
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> PlayerCompetitiveSummarySchema:
    return get_player_competitive_summary(db, profile_key=str(claims["sub"]))
