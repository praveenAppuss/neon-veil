export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOADER: 'PreloaderScene',
  MAIN_MENU: 'MainMenuScene',
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

export const GAME_DISPLAY_CONFIG = {
  baseWidth: 1280,
  baseHeight: 720,
  minWidth: 640,
  minHeight: 360,
  backgroundColor: '#07090F',
  maxFps: 60,
} as const;

export const BRIDGE_EVENT_NAMES = {
  ENGINE_READY: 'engine:ready',
  PRELOAD_PROGRESS: 'engine:preload_progress',
  SCENE_CHANGED: 'engine:scene_changed',
  ENGINE_ERROR: 'engine:error',
  UI_RESIZE_REQUEST: 'ui:resize_request',
  UI_NAVIGATE_SCENE: 'ui:navigate_scene',
  UI_APPLY_SETTINGS: 'ui:apply_settings',
} as const;

export const GRAPHICS_QUALITY_OPTIONS = ['low', 'medium', 'high', 'ultra'] as const;
export type GraphicsQuality = (typeof GRAPHICS_QUALITY_OPTIONS)[number];
