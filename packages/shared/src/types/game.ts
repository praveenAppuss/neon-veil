import type { GraphicsQuality, SceneKey, WeaponId } from '../constants/game';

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
}

export interface EnemySummarySnapshot {
  nearbyCount: number;
  totalAlive: number;
  defeatedCount: number;
}

export interface CombatHudSnapshot {
  health: PlayerHealthSnapshot;
  weapon: WeaponStatusSnapshot;
  enemies: EnemySummarySnapshot;
}

export interface PlayerDeathPayload {
  districtName: string;
  enemiesDefeated: number;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  fullscreenPreferred: boolean;
  graphicsQuality: GraphicsQuality;
}
