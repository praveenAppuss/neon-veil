from __future__ import annotations

from pydantic import BaseModel, Field


class MissionCompletionRequest(BaseModel):
    mission_id: str = Field(min_length=1, max_length=96)
    reward_claim_id: str = Field(min_length=1, max_length=128)
    xp_earned: int = Field(ge=0, le=50000)
    enemies_eliminated: int = Field(ge=0, le=5000)
    next_mission_id: str | None = Field(default=None, max_length=96)


class PurchaseUpgradeRequest(BaseModel):
    skill_id: str = Field(min_length=1, max_length=64)


class PlayerAttributesResponse(BaseModel):
    max_health: int
    move_speed_multiplier: float
    damage_multiplier: float
    reload_duration_multiplier: float
    crit_chance: float
    crit_multiplier: float
    armor_reduction: float


class ProgressionResponse(BaseModel):
    total_xp: int
    level: int
    current_level_xp: int
    xp_for_next_level: int
    upgrade_points: int
    skill_levels: dict[str, int]
    attributes: PlayerAttributesResponse
    completed_mission_ids: list[str]
    current_mission_id: str
    missions_completed_count: int
    total_eliminations: int
