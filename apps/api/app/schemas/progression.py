from __future__ import annotations

from pydantic import BaseModel, Field


class MissionCompletionRequest(BaseModel):
    mission_id: str = Field(min_length=1, max_length=96)
    xp_earned: int = Field(ge=0, le=50000)
    enemies_eliminated: int = Field(ge=0, le=5000)
    next_mission_id: str | None = Field(default=None, max_length=96)


class ProgressionResponse(BaseModel):
    total_xp: int
    level: int
    completed_mission_ids: list[str]
    current_mission_id: str
    missions_completed_count: int
    total_eliminations: int
