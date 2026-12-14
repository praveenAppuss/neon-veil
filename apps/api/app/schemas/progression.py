from __future__ import annotations

from pydantic import BaseModel, Field

from app.schemas.achievements import PlayerAchievementItemSchema


class MissionCompletionRequest(BaseModel):
    mission_id: str = Field(min_length=1, max_length=96)
    reward_claim_id: str = Field(min_length=1, max_length=128)
    xp_earned: int = Field(ge=0, le=50000)
    enemies_eliminated: int = Field(ge=0, le=5000)
    next_mission_id: str | None = Field(default=None, max_length=96)
    boss_defeated_id: str | None = Field(default=None, max_length=64)


class PurchaseUpgradeRequest(BaseModel):
    skill_id: str = Field(min_length=1, max_length=64)


class EquipWeaponRequest(BaseModel):
    weapon_id: str | None = Field(default=None, max_length=64)
    slot_index: int = Field(ge=0, le=2)


class PurchaseWeaponUpgradeRequest(BaseModel):
    weapon_id: str = Field(min_length=1, max_length=64)
    stat_id: str = Field(min_length=1, max_length=48)
    transaction_id: str = Field(min_length=1, max_length=128)


class WeaponUnlockRecordResponse(BaseModel):
    weapon_id: str
    unlocked_at: str
    source: str


class SelectWorldRequest(BaseModel):
    environment_id: str = Field(min_length=1, max_length=48)
    mission_id: str = Field(min_length=1, max_length=96)


class MissionResultResponse(BaseModel):
    completions: int
    best_xp: int
    best_eliminations: int
    last_completed_at: str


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
    weapon_credits: int
    owned_weapon_ids: list[str]
    equipped_loadout: list[str | None]
    weapon_upgrades: dict[str, dict[str, int]]
    weapon_unlock_history: list[WeaponUnlockRecordResponse]
    current_environment_id: str
    unlocked_environment_ids: list[str]
    unlocked_mission_ids: list[str]
    mission_results: dict[str, MissionResultResponse]
    defeated_boss_ids: list[str]
    newly_unlocked_achievements: list[PlayerAchievementItemSchema] = Field(default_factory=list)
