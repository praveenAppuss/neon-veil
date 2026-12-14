from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class AchievementDefinition(Base, TimestampMixin):
    """Canonical stored achievement definitions synchronized by the backend service."""

    __tablename__ = "achievement_definitions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(96), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    rarity: Mapped[str] = mapped_column(String(24), nullable=False)
    target_value: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    condition_label: Mapped[str] = mapped_column(String(128), nullable=False)


class PlayerAchievement(Base, TimestampMixin):
    """Per-player achievement progress, unlock timestamp, and duplicate-reward guard."""

    __tablename__ = "player_achievements"
    __table_args__ = (
        UniqueConstraint(
            "profile_key",
            "achievement_id",
            name="uq_player_achievement_profile_id",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    profile_key: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    achievement_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    rarity: Mapped[str] = mapped_column(String(24), nullable=False)
    progress_value: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    target_value: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_unlocked: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
    unlocked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    xp_rewarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reward_granted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
