export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOADER: 'PreloaderScene',
  MAIN_MENU: 'MainMenuScene',
  FORGOTTEN_DISTRICT: 'ForgottenDistrictScene',
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

export const DISTRICT_METADATA = {
  FORGOTTEN_DISTRICT: {
    id: 'forgotten-district',
    name: 'THE FORGOTTEN DISTRICT',
    sectorLabel: 'SECTOR 01 // ABANDONED TRANSIT WARD',
  },
} as const;

export const GAME_DISPLAY_CONFIG = {
  baseWidth: 1280,
  baseHeight: 720,
  minWidth: 640,
  minHeight: 360,
  backgroundColor: '#07090F',
  maxFps: 60,
} as const;

export const API_PATHS_AUTH = {
  register: '/auth/register',
  login: '/auth/login',
  me: '/auth/me',
} as const;

export const API_PATHS_PROGRESSION = {
  get: '/progression',
  completeMission: '/progression/mission-complete',
  purchaseUpgrade: '/progression/upgrades',
  equipWeapon: '/progression/weapons/equip',
  upgradeWeapon: '/progression/weapons/upgrades',
  selectWorld: '/progression/world/select',
} as const;

export const API_PATHS_MULTIPLAYER = {
  status: '/multiplayer/status',
  rooms: '/multiplayer/rooms',
  ws: '/multiplayer/ws',
  claimReward: '/multiplayer/sessions/claim-reward',
  history: '/multiplayer/history',
} as const;

export const API_PATHS_ACHIEVEMENTS = {
  list: '/achievements',
  claim: '/achievements/claim',
} as const;

export const API_PATHS_LEADERBOARD = {
  list: '/leaderboard',
  competitiveMe: '/leaderboard/competitive/me',
} as const;

export const API_PATHS_ADMIN = {
  securityOverview: '/admin/security/overview',
  playerSecurity: (userId: number) => `/admin/security/players/${userId}`,
  restrictPlayer: '/admin/moderation/restrict',
  liftRestriction: '/admin/moderation/lift',
} as const;

export const BRIDGE_EVENT_NAMES = {
  ENGINE_READY: 'engine:ready',
  PRELOAD_PROGRESS: 'engine:preload_progress',
  SCENE_CHANGED: 'engine:scene_changed',
  ENGINE_ERROR: 'engine:error',
  GAME_PAUSE_CHANGED: 'game:pause_changed',
  GAME_DISTRICT_ENTERED: 'game:district_entered',
  GAME_COMBAT_HUD_UPDATED: 'game:combat_hud_updated',
  GAME_PLAYER_DIED: 'game:player_died',
  GAME_MISSION_UPDATED: 'game:mission_updated',
  GAME_MISSION_COMPLETED: 'game:mission_completed',
  GAME_MISSION_FAILED: 'game:mission_failed',
  GAME_LEVEL_UP: 'game:level_up',
  GAME_WEAPON_UNLOCKED: 'game:weapon_unlocked',
  GAME_ENVIRONMENT_EVENT: 'game:environment_event',
  GAME_BOSS_UPDATED: 'game:boss_updated',
  GAME_BOSS_DEFEATED: 'game:boss_defeated',
  GAME_COOP_LOCAL_PLAYER_MOVE: 'game:coop_local_player_move',
  GAME_COOP_ATTACK_ENEMY: 'game:coop_attack_enemy',
  UI_RESIZE_REQUEST: 'ui:resize_request',
  UI_NAVIGATE_SCENE: 'ui:navigate_scene',
  UI_APPLY_SETTINGS: 'ui:apply_settings',
  UI_APPLY_SKILLS: 'ui:apply_skills',
  UI_APPLY_LOADOUT: 'ui:apply_loadout',
  UI_SET_PAUSED: 'ui:set_paused',
  UI_RESTART_DISTRICT: 'ui:restart_district',
  UI_START_MISSION: 'ui:start_mission',
  UI_PLAY_MUSIC: 'ui:play_music',
  UI_COOP_REMOTE_PLAYERS: 'ui:coop_remote_players',
  UI_COOP_ENEMY_STATE: 'ui:coop_enemy_state',
} as const;

export const OBJECTIVE_TYPES = [
  'eliminate',
  'survive_waves',
  'reach_location',
  'collect_items',
  'activate_points',
  'defeat_boss',
] as const;
export type ObjectiveType = (typeof OBJECTIVE_TYPES)[number];

export const DEFAULT_MISSION_ID = 'mission-01-signal-breach';
export const DEFAULT_ENVIRONMENT_ID = 'neon_city';

export { WEAPON_IDS, type WeaponId } from './weapons';

export const GRAPHICS_QUALITY_OPTIONS = ['low', 'medium', 'high', 'ultra'] as const;
export type GraphicsQuality = (typeof GRAPHICS_QUALITY_OPTIONS)[number];
