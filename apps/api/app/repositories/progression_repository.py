from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.progression import PlayerProgression
from app.repositories.base import BaseRepository
from app.services.weapon_inventory import (
    DEFAULT_EQUIPPED_LOADOUT,
    STARTER_WEAPON_IDS,
    default_unlock_history,
)

DEFAULT_SKILL_LEVELS: dict[str, int] = {
    "health_boost": 0,
    "combat_damage": 0,
    "tactical_speed": 0,
    "advanced_reload": 0,
    "critical_strike": 0,
    "defensive_armor": 0,
}


class ProgressionRepository(BaseRepository[PlayerProgression]):
    """Data access layer for PlayerProgression records."""

    def __init__(self, session: Session) -> None:
        super().__init__(session, PlayerProgression)

    def get_by_profile_key(self, profile_key: str) -> PlayerProgression | None:
        stmt = select(PlayerProgression).where(PlayerProgression.profile_key == profile_key)
        return self.session.execute(stmt).scalar_one_or_none()

    def get_or_create(self, profile_key: str) -> PlayerProgression:
        record = self.get_by_profile_key(profile_key)
        if record is not None:
            return record

        record = PlayerProgression(
            profile_key=profile_key,
            total_xp=0,
            level=1,
            upgrade_points=0,
            skill_levels=dict(DEFAULT_SKILL_LEVELS),
            processed_reward_ids=[],
            current_mission_id="mission-01-signal-breach",
            completed_mission_ids=[],
            missions_completed_count=0,
            total_eliminations=0,
            weapon_credits=100,
            owned_weapon_ids=list(STARTER_WEAPON_IDS),
            equipped_loadout=list(DEFAULT_EQUIPPED_LOADOUT),
            weapon_upgrades={},
            weapon_unlock_history=default_unlock_history(),
            processed_upgrade_tx_ids=[],
            current_environment_id="neon_city",
            unlocked_environment_ids=["neon_city"],
            unlocked_mission_ids=["mission-01-signal-breach"],
            mission_results={},
            defeated_boss_ids=[],
            bosses_defeated_count=0,
            unlocked_achievement_count=0,
            multiplayer_victories=0,
        )
        self.session.add(record)
        self.session.commit()
        self.session.refresh(record)
        return record

    def save(self, record: PlayerProgression) -> PlayerProgression:
        self.session.add(record)
        self.session.commit()
        self.session.refresh(record)
        return record
