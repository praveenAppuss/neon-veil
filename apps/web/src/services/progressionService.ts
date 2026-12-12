import {
  API_PATHS_PROGRESSION,
  normalizeSkillLevels,
  type PlayerAttributes,
  type PlayerProgressionSnapshot,
  type SkillId,
} from '@neon-veil/shared';
import { apiClient } from './apiClient';

export interface BackendProgressionPayload {
  total_xp: number;
  level: number;
  current_level_xp: number;
  xp_for_next_level: number;
  upgrade_points: number;
  skill_levels: Record<string, number>;
  attributes: {
    max_health: number;
    move_speed_multiplier: number;
    damage_multiplier: number;
    reload_duration_multiplier: number;
    crit_chance: number;
    crit_multiplier: number;
    armor_reduction: number;
  };
  completed_mission_ids: string[];
  current_mission_id: string;
  missions_completed_count: number;
  total_eliminations: number;
}

export interface RecordMissionCompletionRequest {
  mission_id: string;
  reward_claim_id: string;
  xp_earned: number;
  enemies_eliminated: number;
  next_mission_id: string | null;
}

function mapAttributes(raw: BackendProgressionPayload['attributes']): PlayerAttributes {
  return {
    maxHealth: raw.max_health,
    moveSpeedMultiplier: raw.move_speed_multiplier,
    damageMultiplier: raw.damage_multiplier,
    reloadDurationMultiplier: raw.reload_duration_multiplier,
    critChance: raw.crit_chance,
    critMultiplier: raw.crit_multiplier,
    armorReduction: raw.armor_reduction,
  };
}

function mapFromBackend(data: BackendProgressionPayload): PlayerProgressionSnapshot {
  return {
    totalXp: data.total_xp,
    level: data.level,
    currentLevelXp: data.current_level_xp,
    xpForNextLevel: data.xp_for_next_level,
    upgradePoints: data.upgrade_points,
    skillLevels: normalizeSkillLevels(data.skill_levels),
    attributes: mapAttributes(data.attributes),
    completedMissionIds: data.completed_mission_ids,
    currentMissionId: data.current_mission_id,
    missionsCompletedCount: data.missions_completed_count,
    totalEliminations: data.total_eliminations,
  };
}

export async function fetchBackendProgression(): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.get<BackendProgressionPayload>(API_PATHS_PROGRESSION.get);
  return mapFromBackend(response.data);
}

export async function syncMissionCompletionToBackend(
  payload: RecordMissionCompletionRequest,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.completeMission,
    payload,
  );
  return mapFromBackend(response.data);
}

export async function purchaseUpgradeOnBackend(
  skillId: SkillId,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.purchaseUpgrade,
    { skill_id: skillId },
  );
  return mapFromBackend(response.data);
}
