import type { GraphicsQuality, SceneKey } from '../constants/game';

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

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  fullscreenPreferred: boolean;
  graphicsQuality: GraphicsQuality;
}
