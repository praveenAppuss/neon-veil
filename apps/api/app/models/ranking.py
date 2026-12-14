from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class RankedSeason(Base, TimestampMixin):
    """Competitive ranking season metadata and rating floor configuration."""

    __tablename__ = "ranked_seasons"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    season_number: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)
    code: Mapped[str] = mapped_column(String(48), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(96), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True, nullable=False)
    base_rating: Mapped[int] = mapped_column(Integer, default=1000, nullable=False)
    rating_floor: Mapped[int] = mapped_column(Integer, default=400, nullable=False)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class PlayerCompetitiveProfile(Base, TimestampMixin):
    """Persistent competitive MMR, tier, and win/loss standing per player per season."""

    __tablename__ = "player_competitive_profiles"
    __table_args__ = (
        UniqueConstraint("season_id", "user_id", name="uq_competitive_season_user"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    season_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("ranked_seasons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    profile_key: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    rating: Mapped[int] = mapped_column(Integer, default=1000, index=True, nullable=False)
    peak_rating: Mapped[int] = mapped_column(Integer, default=1000, nullable=False)
    wins: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    losses: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    matches_played: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    win_streak: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    tier: Mapped[str] = mapped_column(String(32), default="silver", index=True, nullable=False)
    last_rating_delta: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class RankedMatchResult(Base, TimestampMixin):
    """Server-verified competitive match ledger and per-match MMR delta history."""

    __tablename__ = "ranked_match_results"
    __table_args__ = (
        UniqueConstraint("session_id", "user_id", name="uq_ranked_match_session_user"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    season_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("ranked_seasons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    session_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    profile_key: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    mission_id: Mapped[str] = mapped_column(String(96), nullable=False)
    outcome: Mapped[str] = mapped_column(String(16), nullable=False)
    rating_before: Mapped[int] = mapped_column(Integer, nullable=False)
    rating_after: Mapped[int] = mapped_column(Integer, nullable=False)
    rating_delta: Mapped[int] = mapped_column(Integer, nullable=False)
    tier_after: Mapped[str] = mapped_column(String(32), nullable=False)
    damage_dealt: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    eliminations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    verified_by_server: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
