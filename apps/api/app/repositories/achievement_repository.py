from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.achievement import AchievementDefinition, PlayerAchievement


class AchievementRepository:
    """Data access layer for achievement definitions and player achievement records."""

    def __init__(self, session: Session) -> None:
        self.session = session

    def get_definitions_map(self) -> dict[str, AchievementDefinition]:
        stmt = select(AchievementDefinition)
        rows = self.session.execute(stmt).scalars().all()
        return {row.id: row for row in rows}

    def get_player_achievements_map(self, profile_key: str) -> dict[str, PlayerAchievement]:
        stmt = select(PlayerAchievement).where(PlayerAchievement.profile_key == profile_key)
        rows = self.session.execute(stmt).scalars().all()
        return {row.achievement_id: row for row in rows}
