import { BRIDGE_EVENT_NAMES, type SceneKey } from '../constants/game';
import type { MusicTrackId } from '../constants/audio';
import type { SkillLevelsMap } from '../constants/progression';
import type {
  BossDefeatedPayload,
  BossHudSnapshot,
  CombatHudSnapshot,
  EnvironmentEventPayload,
  GameBootProgress,
  GameDistrictInfo,
  GamePauseState,
  GameSceneState,
  GameSettings,
  GameViewportSize,
  LevelUpPayload,
  MissionCompletedPayload,
  MissionFailedPayload,
  MissionSnapshot,
  PlayerDeathPayload,
  WeaponLoadoutUpdatePayload,
  WeaponUnlockedPayload,
} from '../types/game';

export interface GameToUiEventMap {
  [BRIDGE_EVENT_NAMES.ENGINE_READY]: GameSceneState;
  [BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS]: GameBootProgress;
  [BRIDGE_EVENT_NAMES.SCENE_CHANGED]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.ENGINE_ERROR]: { message: string };
  [BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED]: GamePauseState;
  [BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED]: GameDistrictInfo;
  [BRIDGE_EVENT_NAMES.GAME_COMBAT_HUD_UPDATED]: CombatHudSnapshot;
  [BRIDGE_EVENT_NAMES.GAME_PLAYER_DIED]: PlayerDeathPayload;
  [BRIDGE_EVENT_NAMES.GAME_MISSION_UPDATED]: MissionSnapshot;
  [BRIDGE_EVENT_NAMES.GAME_MISSION_COMPLETED]: MissionCompletedPayload;
  [BRIDGE_EVENT_NAMES.GAME_MISSION_FAILED]: MissionFailedPayload;
  [BRIDGE_EVENT_NAMES.GAME_LEVEL_UP]: LevelUpPayload;
  [BRIDGE_EVENT_NAMES.GAME_WEAPON_UNLOCKED]: WeaponUnlockedPayload;
  [BRIDGE_EVENT_NAMES.GAME_ENVIRONMENT_EVENT]: EnvironmentEventPayload;
  [BRIDGE_EVENT_NAMES.GAME_BOSS_UPDATED]: BossHudSnapshot | null;
  [BRIDGE_EVENT_NAMES.GAME_BOSS_DEFEATED]: BossDefeatedPayload;
}

export interface UiToGameEventMap {
  [BRIDGE_EVENT_NAMES.UI_RESIZE_REQUEST]: GameViewportSize;
  [BRIDGE_EVENT_NAMES.UI_NAVIGATE_SCENE]: { scene: SceneKey };
  [BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS]: GameSettings;
  [BRIDGE_EVENT_NAMES.UI_APPLY_SKILLS]: SkillLevelsMap;
  [BRIDGE_EVENT_NAMES.UI_APPLY_LOADOUT]: WeaponLoadoutUpdatePayload;
  [BRIDGE_EVENT_NAMES.UI_SET_PAUSED]: { paused: boolean };
  [BRIDGE_EVENT_NAMES.UI_RESTART_DISTRICT]: Record<string, never>;
  [BRIDGE_EVENT_NAMES.UI_START_MISSION]: { missionId: string };
  [BRIDGE_EVENT_NAMES.UI_PLAY_MUSIC]: { trackId: MusicTrackId };
}

export type BridgeEventMap = GameToUiEventMap & UiToGameEventMap;
