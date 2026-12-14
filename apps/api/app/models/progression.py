from __future__ import annotations

from sqlalchemy import JSON, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class PlayerProgression(Base, TimestampMixin):
    """Persists mission completion records, XP, level, upgrade points, and skills."""

    __tablename__ = "player_progressions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    profile_key: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    total_xp: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    level: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    upgrade_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    skill_levels: Mapped[dict[str, int]] = mapped_column(JSON, default=dict, nullable=False)
    processed_reward_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    current_mission_id: Mapped[str] = mapped_column(
        String(96),
        default="mission-01-signal-breach",
        nullable=False,
    )
    completed_mission_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    missions_completed_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_eliminations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    weapon_credits: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
    owned_weapon_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    equipped_loadout: Mapped[list[str | None]] = mapped_column(JSON, default=list, nullable=False)
    weapon_upgrades: Mapped[dict[str, dict[str, int]]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    weapon_unlock_history: Mapped[list[dict[str, str]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    processed_upgrade_tx_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    current_environment_id: Mapped[str] = mapped_column(
        String(48), default="neon_city", nullable=False
    )
    unlocked_environment_ids: Mapped[list[str]] = mapped_column(
        JSON, default=list, nullable=False
    )
    unlocked_mission_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    mission_results: Mapped[dict[str, dict[str, int | str]]] = mapped_column(
        JSON, default=dict, nullable=False
    )
    defeated_boss_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    bosses_defeated_count: Mapped[int] = mapped_column(
        Integer, default=0, index=True, nullable=False
    )
    unlocked_achievement_count: Mapped[int] = mapped_column(
        Integer, default=0, index=True, nullable=False
    )
    multiplayer_victories: Mapped[int] = mapped_column(
        Integer, default=0, index=True, nullable=False
    )
