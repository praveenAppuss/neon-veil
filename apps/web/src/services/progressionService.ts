import {
  API_PATHS_PROGRESSION,
  BOSS_IDS,
  DEFAULT_ENVIRONMENT_ID,
  DEFAULT_EQUIPPED_LOADOUT,
  ENVIRONMENT_IDS,
  STARTER_ENVIRONMENT_IDS,
  STARTER_MISSION_IDS,
  STARTER_WEAPON_IDS,
  WEAPON_IDS,
  normalizeSkillLevels,
  normalizeWeaponUpgradeLevels,
  type BossId,
  type EnvironmentId,
  type MissionCompletionRecord,
  type PlayerAttributes,
  type PlayerProgressionSnapshot,
  type SkillId,
  type WeaponId,
  type WeaponUnlockRecord,
  type WeaponUpgradeStatId,
  type WeaponUpgradesMap,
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
  weapon_credits?: number;
  owned_weapon_ids?: string[];
  equipped_loadout?: Array<string | null>;
  weapon_upgrades?: Record<string, Record<string, number>>;
  weapon_unlock_history?: Array<{
    weapon_id: string;
    unlocked_at: string;
    source: string;
  }>;
  current_environment_id?: string;
  unlocked_environment_ids?: string[];
  unlocked_mission_ids?: string[];
  mission_results?: Record<
    string,
    {
      completions: number;
      best_xp: number;
      best_eliminations: number;
      last_completed_at: string;
    }
  >;
  defeated_boss_ids?: string[];
}

export interface RecordMissionCompletionRequest {
  mission_id: string;
  reward_claim_id: string;
  xp_earned: number;
  enemies_eliminated: number;
  next_mission_id: string | null;
  boss_defeated_id?: string | null;
}

export interface EquipWeaponRequest {
  weapon_id: WeaponId | null;
  slot_index: 0 | 1 | 2;
}

export interface PurchaseWeaponUpgradeRequest {
  weapon_id: WeaponId;
  stat_id: WeaponUpgradeStatId;
  transaction_id: string;
}

export interface SelectWorldRequest {
  environment_id: EnvironmentId;
  mission_id: string;
}

function isEnvironmentId(value: unknown): value is EnvironmentId {
  return typeof value === 'string' && (ENVIRONMENT_IDS as readonly string[]).includes(value);
}

function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && (WEAPON_IDS as readonly string[]).includes(value);
}

function isBossId(value: unknown): value is BossId {
  return typeof value === 'string' && (BOSS_IDS as readonly string[]).includes(value);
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

function mapWeaponUpgrades(
  raw?: Record<string, Record<string, number>>,
): WeaponUpgradesMap {
  const result: WeaponUpgradesMap = {};
  if (!raw) {
    return result;
  }
  for (const [key, stats] of Object.entries(raw)) {
    if (isWeaponId(key)) {
      result[key] = normalizeWeaponUpgradeLevels(stats);
    }
  }
  return result;
}

function mapFromBackend(data: BackendProgressionPayload): PlayerProgressionSnapshot {
  const owned = Array.isArray(data.owned_weapon_ids)
    ? data.owned_weapon_ids.filter(isWeaponId)
    : [...STARTER_WEAPON_IDS];

  const rawLoadout = Array.isArray(data.equipped_loadout)
    ? data.equipped_loadout.slice(0, 3).map((item) => (isWeaponId(item) ? item : null))
    : [...DEFAULT_EQUIPPED_LOADOUT];
  while (rawLoadout.length < 3) {
    rawLoadout.push(null);
  }

  const unlockHistory: WeaponUnlockRecord[] = Array.isArray(data.weapon_unlock_history)
    ? data.weapon_unlock_history
        .filter((entry) => isWeaponId(entry.weapon_id))
        .map((entry) => ({
          weaponId: entry.weapon_id as WeaponId,
          unlockedAt: entry.unlocked_at,
          source: entry.source,
        }))
    : STARTER_WEAPON_IDS.map((weaponId) => ({
        weaponId,
        unlockedAt: 'Starter',
        source: 'Starter Issue',
      }));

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
    weaponCredits: typeof data.weapon_credits === 'number' ? data.weapon_credits : 100,
    ownedWeaponIds: owned,
    equippedLoadout: rawLoadout,
    weaponUpgrades: mapWeaponUpgrades(data.weapon_upgrades),
    weaponUnlockHistory: unlockHistory,
    currentEnvironmentId: isEnvironmentId(data.current_environment_id)
      ? data.current_environment_id
      : DEFAULT_ENVIRONMENT_ID,
    unlockedEnvironmentIds: Array.isArray(data.unlocked_environment_ids)
      ? data.unlocked_environment_ids.filter(isEnvironmentId)
      : [...STARTER_ENVIRONMENT_IDS],
    unlockedMissionIds: Array.isArray(data.unlocked_mission_ids)
      ? data.unlocked_mission_ids.filter((id): id is string => typeof id === 'string')
      : [...STARTER_MISSION_IDS],
    missionResults: mapMissionResults(data.mission_results),
    defeatedBossIds: Array.isArray(data.defeated_boss_ids)
      ? data.defeated_boss_ids.filter(isBossId)
      : [],
  };
}

function mapMissionResults(
  raw?: BackendProgressionPayload['mission_results'],
): Record<string, MissionCompletionRecord> {
  const mapped: Record<string, MissionCompletionRecord> = {};
  if (!raw) {
    return mapped;
  }
  for (const [missionId, entry] of Object.entries(raw)) {
    if (entry && typeof entry === 'object') {
      mapped[missionId] = {
        completions: entry.completions ?? 0,
        bestXp: entry.best_xp ?? 0,
        bestEliminations: entry.best_eliminations ?? 0,
        lastCompletedAt: entry.last_completed_at ?? '',
      };
    }
  }
  return mapped;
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

export async function equipWeaponOnBackend(
  payload: EquipWeaponRequest,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.equipWeapon,
    payload,
  );
  return mapFromBackend(response.data);
}

export async function purchaseWeaponUpgradeOnBackend(
  payload: PurchaseWeaponUpgradeRequest,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.upgradeWeapon,
    payload,
  );
  return mapFromBackend(response.data);
}

export async function selectWorldTargetOnBackend(
  payload: SelectWorldRequest,
): Promise<PlayerProgressionSnapshot> {
  const response = await apiClient.post<BackendProgressionPayload>(
    API_PATHS_PROGRESSION.selectWorld,
    payload,
  );
  return mapFromBackend(response.data);
}
