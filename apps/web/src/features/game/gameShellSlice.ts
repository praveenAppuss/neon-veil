import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DISTRICT_METADATA,
  SCENE_KEYS,
  type BossDefeatedPayload,
  type BossHudSnapshot,
  type CombatHudSnapshot,
  type EnvironmentEventPayload,
  type GameDistrictInfo,
  type GameEngineStatus,
  type LevelUpPayload,
  type MissionCompletedPayload,
  type MissionFailedPayload,
  type MissionSnapshot,
  type PlayerDeathPayload,
  type SceneKey,
} from '@neon-veil/shared';

export const INITIAL_COMBAT_HUD: CombatHudSnapshot = {
  health: {
    hp: 100,
    maxHp: 100,
    isDead: false,
    isInvulnerable: false,
  },
  weapon: {
    weaponId: 'pistol',
    weaponName: 'MK-IV Pulse Pistol',
    slotNumber: 1,
    ammoInMag: 12,
    magSize: 12,
    reserveAmmo: 96,
    isReloading: false,
    reloadProgress: 0,
  },
  enemies: {
    nearbyCount: 0,
    totalAlive: 0,
    defeatedCount: 0,
  },
  boss: null,
};

export interface GameShellState {
  engineStatus: GameEngineStatus;
  activeScene: SceneKey;
  preloadProgress: number;
  lastError: string | null;
  isPaused: boolean;
  districtName: string;
  sectorLabel: string;
  combatHud: CombatHudSnapshot;
  deathSummary: PlayerDeathPayload | null;
  mission: MissionSnapshot | null;
  missionCompleted: MissionCompletedPayload | null;
  missionFailed: MissionFailedPayload | null;
  levelUpEvent: LevelUpPayload | null;
  environmentEvent: EnvironmentEventPayload | null;
}

const initialState: GameShellState = {
  engineStatus: 'idle',
  activeScene: SCENE_KEYS.BOOT,
  preloadProgress: 0,
  lastError: null,
  isPaused: false,
  districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
  sectorLabel: DISTRICT_METADATA.FORGOTTEN_DISTRICT.sectorLabel,
  combatHud: INITIAL_COMBAT_HUD,
  deathSummary: null,
  mission: null,
  missionCompleted: null,
  missionFailed: null,
  levelUpEvent: null,
  environmentEvent: null,
};

export const gameShellSlice = createSlice({
  name: 'gameShell',
  initialState,
  reducers: {
    setEngineBooting(state) {
      state.engineStatus = 'booting';
      state.preloadProgress = 0;
      state.lastError = null;
      state.isPaused = false;
      state.deathSummary = null;
      state.missionCompleted = null;
      state.missionFailed = null;
      state.levelUpEvent = null;
      state.combatHud = INITIAL_COMBAT_HUD;
    },
    setPreloadProgress(state, action: PayloadAction<number>) {
      state.engineStatus = 'preloading';
      state.preloadProgress = Math.max(0, Math.min(1, action.payload));
    },
    setActiveScene(state, action: PayloadAction<SceneKey>) {
      state.activeScene = action.payload;
    },
    setEngineReady(state, action: PayloadAction<SceneKey>) {
      state.engineStatus = 'ready';
      state.activeScene = action.payload;
      state.preloadProgress = 1;
    },
    setEngineError(state, action: PayloadAction<string>) {
      state.engineStatus = 'error';
      state.lastError = action.payload;
    },
    setPaused(state, action: PayloadAction<boolean>) {
      state.isPaused = action.payload;
    },
    setDistrictInfo(state, action: PayloadAction<GameDistrictInfo>) {
      state.districtName = action.payload.districtName;
      state.sectorLabel = action.payload.sectorLabel;
    },
    setCombatHud(state, action: PayloadAction<CombatHudSnapshot>) {
      state.combatHud = {
        ...action.payload,
        boss: action.payload.boss !== undefined ? action.payload.boss : state.combatHud.boss ?? null,
      };
      if (!action.payload.health.isDead) {
        state.deathSummary = null;
      }
    },
    setBossHud(state, action: PayloadAction<BossHudSnapshot | null>) {
      state.combatHud.boss = action.payload;
    },
    setBossDefeated(state, action: PayloadAction<BossDefeatedPayload>) {
      if (state.combatHud.boss && state.combatHud.boss.bossId === action.payload.bossId) {
        state.combatHud.boss = {
          ...state.combatHud.boss,
          hp: 0,
          hpPercent: 0,
          defeated: true,
          shieldActive: false,
          vulnerable: false,
          activeTelegraph: null,
        };
      }
    },
    setPlayerDied(state, action: PayloadAction<PlayerDeathPayload>) {
      state.deathSummary = action.payload;
      state.isPaused = false;
    },
    setMissionSnapshot(state, action: PayloadAction<MissionSnapshot>) {
      state.mission = action.payload;
      if (action.payload.status === 'active') {
        state.missionCompleted = null;
        state.missionFailed = null;
      }
    },
    setMissionCompleted(state, action: PayloadAction<MissionCompletedPayload>) {
      state.missionCompleted = action.payload;
      state.missionFailed = null;
      state.isPaused = false;
    },
    setMissionFailed(state, action: PayloadAction<MissionFailedPayload>) {
      state.missionFailed = action.payload;
      state.missionCompleted = null;
      state.isPaused = false;
    },
    setLevelUpEvent(state, action: PayloadAction<LevelUpPayload>) {
      state.levelUpEvent = action.payload;
    },
    setEnvironmentEvent(state, action: PayloadAction<EnvironmentEventPayload | null>) {
      state.environmentEvent = action.payload;
    },
    clearLevelUpEvent(state) {
      state.levelUpEvent = null;
    },
    clearPlayerDeath(state) {
      state.deathSummary = null;
      state.missionCompleted = null;
      state.missionFailed = null;
      state.levelUpEvent = null;
      state.isPaused = false;
      state.combatHud = INITIAL_COMBAT_HUD;
    },
    resetEngineState() {
      return initialState;
    },
  },
});

export const {
  setEngineBooting,
  setPreloadProgress,
  setActiveScene,
  setEngineReady,
  setEngineError,
  setPaused,
  setDistrictInfo,
  setCombatHud,
  setBossHud,
  setBossDefeated,
  setPlayerDied,
  setMissionSnapshot,
  setMissionCompleted,
  setMissionFailed,
  setLevelUpEvent,
  setEnvironmentEvent,
  clearLevelUpEvent,
  clearPlayerDeath,
  resetEngineState,
} = gameShellSlice.actions;

export default gameShellSlice.reducer;
