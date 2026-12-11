import { BRIDGE_EVENT_NAMES, type SceneKey } from '../constants/game';
import type {
  GameBootProgress,
  GameSceneState,
  GameSettings,
  GameViewportSize,
} from '../types/game';

export interface GameToUiEventMap {
  [BRIDGE_EVENT_NAMES.ENGINE_READY]: GameSceneState;
  [BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS]: GameBootProgress;
  [BRIDGE_EVENT_NAMES.SCENE_CHANGED]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.ENGINE_ERROR]: { message: string };
}

export interface UiToGameEventMap {
  [BRIDGE_EVENT_NAMES.UI_RESIZE_REQUEST]: GameViewportSize;
  [BRIDGE_EVENT_NAMES.UI_NAVIGATE_SCENE]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS]: GameSettings;
}

export type BridgeEventMap = GameToUiEventMap & UiToGameEventMap;
