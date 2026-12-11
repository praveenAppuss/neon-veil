import { BRIDGE_EVENT_NAMES, type SceneKey } from '../constants/game';
import type {
  GameBootProgress,
  GameDistrictInfo,
  GamePauseState,
  GameSceneState,
  GameSettings,
  GameViewportSize,
} from '../types/game';

export interface GameToUiEventMap {
  [BRIDGE_EVENT_NAMES.ENGINE_READY]: GameSceneState;
  [BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS]: GameBootProgress;
  [BRIDGE_EVENT_NAMES.SCENE_CHANGED]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.ENGINE_ERROR]: { message: string };
  [BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED]: GamePauseState;
  [BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED]: GameDistrictInfo;
}

export interface UiToGameEventMap {
  [BRIDGE_EVENT_NAMES.UI_RESIZE_REQUEST]: GameViewportSize;
  [BRIDGE_EVENT_NAMES.UI_NAVIGATE_SCENE]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS]: GameSettings;
  [BRIDGE_EVENT_NAMES.UI_SET_PAUSED]: { paused: boolean };
}

export type BridgeEventMap = GameToUiEventMap & UiToGameEventMap;
