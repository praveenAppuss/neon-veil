from __future__ import annotations

import math
from dataclasses import dataclass

from fastapi import status
from sqlalchemy import String, and_, asc, cast, desc, func, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.progression import PlayerProgression
from app.models.user import User
from app.schemas.achievements import (
    LeaderboardCategoryLiteral,
    LeaderboardEntrySchema,
    LeaderboardResponseSchema,
)


@dataclass(frozen=True)
class LeaderboardCategorySpec:
    id: LeaderboardCategoryLiteral
    label: str
    metric_label: str
    available: bool
    unavailable_reason: str | None = None


LEADERBOARD_CATEGORIES: dict[str, LeaderboardCategorySpec] = {
    "level": LeaderboardCategorySpec(
        id="level",
        label="Highest Level",
        metric_label="Agent Level",
        available=True,
    ),
    "total_xp": LeaderboardCategorySpec(
        id="total_xp",
        label="Total XP",
        metric_label="Total XP",
        available=True,
    ),
    "missions_completed": LeaderboardCategorySpec(
        id="missions_completed",
        label="Missions Completed",
        metric_label="Missions",
        available=True,
    ),
    "bosses_defeated": LeaderboardCategorySpec(
        id="bosses_defeated",
        label="Bosses Defeated",
        metric_label="Bosses",
        available=True,
    ),
    "achievements": LeaderboardCategorySpec(
        id="achievements",
        label="Achievement Completion",
        metric_label="Achievements",
        available=True,
    ),
    "multiplayer_victories": LeaderboardCategorySpec(
        id="multiplayer_victories",
        label="Multiplayer Victories",
        metric_label="Co-op Wins",
        available=False,
        unavailable_reason=(
            "Multiplayer match results are unavailable until real-time co-op combat is "
            "implemented in a future stage."
        ),
    ),
}


def _avatar_label(username: str) -> str:
    clean = "".join(ch for ch in username.upper() if ch.isalnum())
    return (clean[:2] or "NV").ljust(2, "X")[:2]


def _get_sort_columns(category: str):
    if category == "level":
        return PlayerProgression.level, PlayerProgression.total_xp
    if category == "missions_completed":
        return PlayerProgression.missions_completed_count, PlayerProgression.total_xp
    if category == "bosses_defeated":
        return PlayerProgression.bosses_defeated_count, PlayerProgression.total_xp
    if category == "achievements":
        return PlayerProgression.unlocked_achievement_count, PlayerProgression.total_xp
    return PlayerProgression.total_xp, PlayerProgression.level


def _extract_metric_tuple(prog: PlayerProgression, category: str) -> tuple[int, int]:
    if category == "level":
        return int(prog.level or 1), int(prog.total_xp or 0)
    if category == "missions_completed":
        return int(prog.missions_completed_count or 0), int(prog.total_xp or 0)
    if category == "bosses_defeated":
        return int(prog.bosses_defeated_count or 0), int(prog.total_xp or 0)
    if category == "achievements":
        return int(prog.unlocked_achievement_count or 0), int(prog.total_xp or 0)
    return int(prog.total_xp or 0), int(prog.level or 1)


def _count_strictly_ahead(
    session: Session,
    category: str,
    metric_tuple: tuple[int, int],
) -> int:
    primary_col, secondary_col = _get_sort_columns(category)
    primary_val, secondary_val = metric_tuple
    join_cond = PlayerProgression.profile_key == ("user:" + cast(User.id, String))
    ahead_filter = or_(
        primary_col > primary_val,
        and_(primary_col == primary_val, secondary_col > secondary_val),
    )
    stmt = (
        select(func.count(User.id))
        .select_from(User)
        .join(PlayerProgression, join_cond)
        .where(User.is_active.is_(True), ahead_filter)
    )
    return int(session.execute(stmt).scalar_one() or 0)


def _to_entry_schema(
    user: User,
    prog: PlayerProgression,
    *,
    category: str,
    rank: int,
    current_profile_key: str | None,
) -> LeaderboardEntrySchema:
    primary_val, _ = _extract_metric_tuple(prog, category)
    return LeaderboardEntrySchema(
        rank=rank,
        username=user.username,
        avatarLabel=_avatar_label(user.username),
        level=int(prog.level or 1),
        totalXp=int(prog.total_xp or 0),
        missionsCompleted=int(prog.missions_completed_count or 0),
        bossesDefeated=int(prog.bosses_defeated_count or 0),
        achievementsUnlocked=int(prog.unlocked_achievement_count or 0),
        multiplayerVictories=int(prog.multiplayer_victories or 0),
        metricValue=primary_val,
        isCurrentUser=bool(current_profile_key and prog.profile_key == current_profile_key),
    )


def get_global_leaderboard(
    session: Session,
    *,
    category: str = "total_xp",
    page: int = 1,
    page_size: int = 10,
    current_profile_key: str | None = None,
) -> LeaderboardResponseSchema:
    spec = LEADERBOARD_CATEGORIES.get(category)
    if spec is None:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_LEADERBOARD_CATEGORY",
            message=f"Unknown leaderboard category '{category}'.",
        )

    if not spec.available:
        return LeaderboardResponseSchema(
            category=spec.id,
            categoryLabel=spec.label,
            metricLabel=spec.metric_label,
            available=False,
            unavailableReason=spec.unavailable_reason,
            page=1,
            pageSize=page_size,
            totalPlayers=0,
            totalPages=1,
            entries=[],
            currentPlayer=None,
        )

    join_cond = PlayerProgression.profile_key == ("user:" + cast(User.id, String))
    total_stmt = (
        select(func.count(User.id))
        .select_from(User)
        .join(PlayerProgression, join_cond)
        .where(User.is_active.is_(True))
    )
    total_players = int(session.execute(total_stmt).scalar_one() or 0)
    total_pages = max(1, math.ceil(total_players / page_size)) if total_players > 0 else 1

    primary_col, secondary_col = _get_sort_columns(category)
    rows_stmt = (
        select(User, PlayerProgression)
        .join(PlayerProgression, join_cond)
        .where(User.is_active.is_(True))
        .order_by(desc(primary_col), desc(secondary_col), asc(User.id))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = session.execute(rows_stmt).all()

    entries: list[LeaderboardEntrySchema] = []
    if rows:
        first_tuple = _extract_metric_tuple(rows[0][1], category)
        prev_rank = 1 + _count_strictly_ahead(session, category, first_tuple)
        prev_tuple = first_tuple

        for idx, (user, prog) in enumerate(rows):
            metric_tuple = _extract_metric_tuple(prog, category)
            if idx == 0:
                rank = prev_rank
            elif metric_tuple == prev_tuple:
                rank = prev_rank
            else:
                # Standard competition ranking (1, 1, 3) across global position
                rank = (page - 1) * page_size + idx + 1
                prev_rank = rank
                prev_tuple = metric_tuple

            entries.append(
                _to_entry_schema(
                    user,
                    prog,
                    category=category,
                    rank=rank,
                    current_profile_key=current_profile_key,
                )
            )

    current_player: LeaderboardEntrySchema | None = None
    if current_profile_key:
        self_stmt = (
            select(User, PlayerProgression)
            .join(PlayerProgression, join_cond)
            .where(User.is_active.is_(True), PlayerProgression.profile_key == current_profile_key)
        )
        self_row = session.execute(self_stmt).first()
        if self_row is not None:
            self_user, self_prog = self_row
            self_tuple = _extract_metric_tuple(self_prog, category)
            self_rank = 1 + _count_strictly_ahead(session, category, self_tuple)
            current_player = _to_entry_schema(
                self_user,
                self_prog,
                category=category,
                rank=self_rank,
                current_profile_key=current_profile_key,
            )

    return LeaderboardResponseSchema(
        category=spec.id,
        categoryLabel=spec.label,
        metricLabel=spec.metric_label,
        available=True,
        unavailableReason=None,
        page=page,
        pageSize=page_size,
        totalPlayers=total_players,
        totalPages=total_pages,
        entries=entries,
        currentPlayer=current_player,
    )
