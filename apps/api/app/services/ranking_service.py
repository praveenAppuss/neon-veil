from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.ranking import PlayerCompetitiveProfile, RankedMatchResult, RankedSeason
from app.schemas.ranking import (
    CompetitiveSeasonSchema,
    PlayerCompetitiveSummarySchema,
    RankedMatchHistoryItemSchema,
    RankTierLiteral,
)
from app.services.anti_cheat_service import parse_user_id_from_profile_key
from app.services.world_progression import MISSION_EXPECTED_BOSS

RANKING_K_FACTOR = 32
DEFAULT_BASE_RATING = 1000
DEFAULT_RATING_FLOOR = 400


def compute_rank_tier(rating: int) -> RankTierLiteral:
    if rating >= 1900:
        return "apex_signal"
    if rating >= 1600:
        return "cyber_diamond"
    if rating >= 1350:
        return "platinum"
    if rating >= 1150:
        return "gold"
    if rating >= 950:
        return "silver"
    return "bronze"


def _mission_difficulty_offset(mission_id: str) -> int:
    if mission_id in MISSION_EXPECTED_BOSS:
        return 140
    if "07" in mission_id or "08" in mission_id or "09" in mission_id or "10" in mission_id:
        return 90
    if "04" in mission_id or "05" in mission_id or "06" in mission_id:
        return 45
    return 0


def calculate_competitive_rating_delta(
    *,
    current_rating: int,
    outcome: str,
    mission_id: str,
    damage_dealt: int,
    eliminations: int,
    boss_contributed: bool,
    rating_floor: int = DEFAULT_RATING_FLOOR,
) -> tuple[int, int]:
    """
    Deterministic competitive rating formula combining expected Elo performance vs
    mission difficulty and server-verified combat contribution.
    """
    target_rating = DEFAULT_BASE_RATING + _mission_difficulty_offset(mission_id)
    expected_score = 1.0 / (1.0 + 10.0 ** ((target_rating - current_rating) / 400.0))

    perf_bonus = min(
        12,
        max(0, damage_dealt) // 120 + max(0, eliminations) * 2 + (4 if boss_contributed else 0),
    )
    if outcome == "win":
        delta = max(8, round(RANKING_K_FACTOR * (1.0 - expected_score)) + perf_bonus)
    else:
        raw_loss = max(5, round((RANKING_K_FACTOR * 0.75) * expected_score))
        delta = -raw_loss

    next_rating = max(rating_floor, current_rating + delta)
    actual_delta = next_rating - current_rating
    return next_rating, actual_delta


def ensure_active_season(session: Session) -> RankedSeason:
    season = session.execute(
        select(RankedSeason).where(RankedSeason.is_active.is_(True)).order_by(desc(RankedSeason.season_number))
    ).scalar_one_or_none()
    if season is not None:
        return season

    season = RankedSeason(
        season_number=1,
        code="S1-SIGNAL-ZERO",
        title="Season 1: Signal Zero",
        is_active=True,
        base_rating=DEFAULT_BASE_RATING,
        rating_floor=DEFAULT_RATING_FLOOR,
        starts_at=datetime.now(timezone.utc),
        ends_at=None,
    )
    session.add(season)
    session.commit()
    session.refresh(season)
    return season


def to_season_schema(season: RankedSeason) -> CompetitiveSeasonSchema:
    starts = season.starts_at
    ends = season.ends_at
    return CompetitiveSeasonSchema(
        seasonNumber=season.season_number,
        code=season.code,
        title=season.title,
        isActive=bool(season.is_active),
        baseRating=season.base_rating,
        ratingFloor=season.rating_floor,
        startsAt=starts.isoformat() if starts else datetime.now(timezone.utc).isoformat(),
        endsAt=ends.isoformat() if ends else None,
    )


def get_or_create_competitive_profile(
    session: Session,
    *,
    season: RankedSeason,
    user_id: int,
    profile_key: str,
) -> PlayerCompetitiveProfile:
    profile = session.execute(
        select(PlayerCompetitiveProfile).where(
            PlayerCompetitiveProfile.season_id == season.id,
            PlayerCompetitiveProfile.user_id == user_id,
        )
    ).scalar_one_or_none()
    if profile is not None:
        return profile

    profile = PlayerCompetitiveProfile(
        season_id=season.id,
        user_id=user_id,
        profile_key=profile_key,
        rating=season.base_rating,
        peak_rating=season.base_rating,
        wins=0,
        losses=0,
        matches_played=0,
        win_streak=0,
        tier=compute_rank_tier(season.base_rating),
        last_rating_delta=0,
    )
    session.add(profile)
    session.flush()
    return profile


def settle_verified_match_rating(
    session: Session,
    *,
    session_id: str,
    profile_key: str,
    mission_id: str,
    outcome: str,
    damage_dealt: int,
    eliminations: int,
    boss_contributed: bool,
) -> RankedMatchResult | None:
    """
    Records a server-verified competitive match result and updates the player's seasonal
    rating deterministically. Deduplicated per (session_id, user_id).
    """
    user_id = parse_user_id_from_profile_key(profile_key)
    if user_id is None:
        return None

    existing = session.execute(
        select(RankedMatchResult).where(
            RankedMatchResult.session_id == session_id,
            RankedMatchResult.user_id == user_id,
        )
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    season = ensure_active_season(session)
    profile = get_or_create_competitive_profile(
        session,
        season=season,
        user_id=user_id,
        profile_key=profile_key,
    )

    rating_before = int(profile.rating)
    rating_after, delta = calculate_competitive_rating_delta(
        current_rating=rating_before,
        outcome="win" if outcome == "win" else "loss",
        mission_id=mission_id,
        damage_dealt=damage_dealt,
        eliminations=eliminations,
        boss_contributed=boss_contributed,
        rating_floor=int(season.rating_floor),
    )
    tier_after = compute_rank_tier(rating_after)

    profile.rating = rating_after
    profile.peak_rating = max(int(profile.peak_rating), rating_after)
    profile.matches_played = int(profile.matches_played) + 1
    if outcome == "win":
        profile.wins = int(profile.wins) + 1
        profile.win_streak = int(profile.win_streak) + 1
    else:
        profile.losses = int(profile.losses) + 1
        profile.win_streak = 0
    profile.tier = tier_after
    profile.last_rating_delta = delta
    session.add(profile)

    ledger = RankedMatchResult(
        season_id=season.id,
        session_id=session_id,
        user_id=user_id,
        profile_key=profile_key,
        mission_id=mission_id,
        outcome="win" if outcome == "win" else "loss",
        rating_before=rating_before,
        rating_after=rating_after,
        rating_delta=delta,
        tier_after=tier_after,
        damage_dealt=max(0, damage_dealt),
        eliminations=max(0, eliminations),
        verified_by_server=True,
    )
    session.add(ledger)
    session.commit()
    session.refresh(ledger)
    return ledger


def get_player_competitive_summary(
    session: Session,
    profile_key: str,
) -> PlayerCompetitiveSummarySchema:
    season = ensure_active_season(session)
    user_id = parse_user_id_from_profile_key(profile_key)
    if user_id is None:
        return PlayerCompetitiveSummarySchema(
            season=to_season_schema(season),
            rating=season.base_rating,
            peakRating=season.base_rating,
            tier=compute_rank_tier(season.base_rating),
            wins=0,
            losses=0,
            matchesPlayed=0,
            winStreak=0,
            lastRatingDelta=0,
            recentMatches=[],
        )

    profile = session.execute(
        select(PlayerCompetitiveProfile).where(
            PlayerCompetitiveProfile.season_id == season.id,
            PlayerCompetitiveProfile.user_id == user_id,
        )
    ).scalar_one_or_none()

    rows = (
        session.execute(
            select(RankedMatchResult)
            .where(
                RankedMatchResult.season_id == season.id,
                RankedMatchResult.user_id == user_id,
            )
            .order_by(desc(RankedMatchResult.created_at), desc(RankedMatchResult.id))
            .limit(15)
        )
        .scalars()
        .all()
    )

    history = [
        RankedMatchHistoryItemSchema(
            sessionId=r.session_id,
            missionId=r.mission_id,
            outcome="win" if r.outcome == "win" else "loss",
            ratingBefore=r.rating_before,
            ratingAfter=r.rating_after,
            ratingDelta=r.rating_delta,
            tierAfter=compute_rank_tier(r.rating_after),
            damageDealt=r.damage_dealt,
            eliminations=r.eliminations,
            verifiedByServer=bool(r.verified_by_server),
            createdAt=r.created_at.isoformat() if r.created_at else "",
        )
        for r in rows
    ]

    rating = int(profile.rating) if profile else season.base_rating
    return PlayerCompetitiveSummarySchema(
        season=to_season_schema(season),
        rating=rating,
        peakRating=int(profile.peak_rating) if profile else rating,
        tier=compute_rank_tier(rating),
        wins=int(profile.wins) if profile else 0,
        losses=int(profile.losses) if profile else 0,
        matchesPlayed=int(profile.matches_played) if profile else 0,
        winStreak=int(profile.win_streak) if profile else 0,
        lastRatingDelta=int(profile.last_rating_delta) if profile else 0,
        recentMatches=history,
    )
