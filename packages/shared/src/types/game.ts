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

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  fullscreenPreferred: boolean;
  graphicsQuality: GraphicsQuality;
}
