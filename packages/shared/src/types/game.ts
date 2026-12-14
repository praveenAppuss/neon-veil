import type { BossId, BossPhaseNumber } from '../constants/bosses';
import type { GraphicsQuality, ObjectiveType, SceneKey, WeaponId } from '../constants/game';
import type { LevelProgressInfo, PlayerAttributes, SkillLevelsMap } from '../constants/progression';

export type GameEngineStatus = 'idle' | 'booting' | 'preloading' | 'ready' | 'error';

export interface GameBootProgress {
  progress: number;
  currentAsset: string;
}

export interface GameSceneState {
  activeScene: SceneKey;
  status: GameEngineStatus;
}

export interface GameViewportSize {
  width: number;
  height: number;
}

export interface GamePauseState {
  paused: boolean;
  source: 'keyboard' | 'ui';
}

export interface GameDistrictInfo {
  districtId: string;
  districtName: string;
  sectorLabel: string;
  environmentId?: import('../constants/environments').EnvironmentId;
}

export interface EnvironmentEventPayload {
  kind: 'hazard_damage' | 'door_unlocked' | 'environment_loaded';
  label: string;
  damageApplied?: number;
}

export interface PlayerHealthSnapshot {
  hp: number;
  maxHp: number;
  isDead: boolean;
  isInvulnerable: boolean;
}

export interface WeaponStatusSnapshot {
  weaponId: WeaponId;
  weaponName: string;
  slotNumber: 1 | 2 | 3;
  ammoInMag: number;
  magSize: number;
  reserveAmmo: number;
  isReloading: boolean;
  reloadProgress: number;
  category?: import('../constants/weapons').WeaponCategory;
  rarity?: import('../constants/weapons').WeaponRarity;
  effectiveDamage?: number;
  effectiveAccuracy?: number;
}

export interface EnemySummarySnapshot {
  nearbyCount: number;
  totalAlive: number;
  defeatedCount: number;
}

export interface BossHudSnapshot {
  bossId: BossId;
  name: string;
  codename: string;
  hp: number;
  maxHp: number;
  hpPercent: number;
  phase: BossPhaseNumber;
  phaseLabel: string;
  shieldActive: boolean;
  vulnerable: boolean;
  activeTelegraph: string | null;
  defeated: boolean;
}

export interface BossDefeatedPayload {
  bossId: BossId;
  bossName: string;
  xpBonus: number;
  creditsBonus: number;
}

export interface CombatHudSnapshot {
  health: PlayerHealthSnapshot;
  weapon: WeaponStatusSnapshot;
  enemies: EnemySummarySnapshot;
  boss?: BossHudSnapshot | null;
}

export interface PlayerDeathPayload {
  districtName: string;
  enemiesDefeated: number;
}

export type MissionStatus = 'idle' | 'active' | 'completed' | 'failed';
export type WavePhaseStatus = 'idle' | 'active' | 'intermission' | 'completed';

export interface MissionObjectiveSnapshot {
  id: string;
  type: ObjectiveType;
  label: string;
  current: number;
  target: number;
  completed: boolean;
}

export interface MissionWaveSnapshot {
  currentWave: number;
  totalWaves: number;
  status: WavePhaseStatus;
  enemiesRemainingInWave: number;
  intermissionSecondsRemaining: number;
}

export interface MissionRewardSummary {
  baseMissionXp: number;
  eliminationXp: number;
  waveBonusXp: number;
  totalXpEarned: number;
  enemiesEliminated: number;
}

export interface MissionNotificationPayload {
  id: string;
  title: string;
  message: string;
  tone: 'cyan' | 'violet' | 'emerald' | 'crimson';
}

export interface MissionSnapshot {
  missionId: string;
  missionTitle: string;
  missionDescription: string;
  nextMissionId: string | null;
  status: MissionStatus;
  failureReason: string | null;
  objectives: MissionObjectiveSnapshot[];
  wave: MissionWaveSnapshot;
  xpEarned: number;
  totalPlayerXp: number;
  levelProgress: LevelProgressInfo;
  latestNotification: MissionNotificationPayload | null;
}

export interface MissionCompletedPayload {
  missionId: string;
  missionTitle: string;
  nextMissionId: string | null;
  objectivesCompleted: number;
  totalObjectives: number;
  rewards: MissionRewardSummary;
  totalPlayerXp: number;
  levelProgress: LevelProgressInfo;
  rewardClaimId: string;
  weaponCreditsEarned?: number;
  unlockedWeaponIds?: WeaponId[];
  bossDefeatedId?: BossId;
}

export interface WeaponUnlockedPayload {
  weaponIds: WeaponId[];
  source: string;
}

export interface WeaponLoadoutUpdatePayload {
  equippedLoadout: (WeaponId | null)[];
  weaponUpgrades: import('../constants/weapons').WeaponUpgradesMap;
}

export interface LevelUpPayload {
  previousLevel: number;
  newLevel: number;
  upgradePointsGained: number;
  totalPlayerXp: number;
}

export interface MissionFailedPayload {
  missionId: string;
  missionTitle: string;
  reason: string;
  objectivesCompleted: number;
  totalObjectives: number;
  enemiesEliminated: number;
  xpEarned: number;
}

export interface PlayerProgressionSnapshot {
  totalXp: number;
  level: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  upgradePoints: number;
  skillLevels: SkillLevelsMap;
  attributes: PlayerAttributes;
  completedMissionIds: string[];
  currentMissionId: string;
  missionsCompletedCount: number;
  totalEliminations: number;
  weaponCredits: number;
  ownedWeaponIds: WeaponId[];
  equippedLoadout: (WeaponId | null)[];
  weaponUpgrades: import('../constants/weapons').WeaponUpgradesMap;
  weaponUnlockHistory: import('../constants/weapons').WeaponUnlockRecord[];
  unlockedEnvironmentIds?: import('../constants/environments').EnvironmentId[];
  unlockedMissionIds?: string[];
  currentEnvironmentId?: import('../constants/environments').EnvironmentId;
  missionResults?: Record<string, import('../constants/environments').MissionCompletionRecord>;
  defeatedBossIds?: BossId[];
}

export interface AuthUserSummary {
  id: number;
  username: string;
  email: string;
  role?: 'player' | 'admin';
  is_restricted?: boolean;
  restricted_until?: string | null;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambientVolume?: number;
  muted?: boolean;
  audioEnabled?: boolean;
  fullscreenPreferred: boolean;
  graphicsQuality: GraphicsQuality;
  reducedMotion?: boolean;
}
