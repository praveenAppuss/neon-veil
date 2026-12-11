import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DISTRICT_METADATA,
  SCENE_KEYS,
  type GameDistrictInfo,
  type GameEngineStatus,
  type SceneKey,
} from '@neon-veil/shared';

export interface GameShellState {
  engineStatus: GameEngineStatus;
  activeScene: SceneKey;
  preloadProgress: number;
  lastError: string | null;
  isPaused: boolean;
  districtName: string;
  sectorLabel: string;
}

const initialState: GameShellState = {
  engineStatus: 'idle',
  activeScene: SCENE_KEYS.BOOT,
  preloadProgress: 0,
  lastError: null,
  isPaused: false,
  districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
  sectorLabel: DISTRICT_METADATA.FORGOTTEN_DISTRICT.sectorLabel,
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
  resetEngineState,
} = gameShellSlice.actions;

export default gameShellSlice.reducer;
