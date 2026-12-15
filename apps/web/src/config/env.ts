import { GAME_IDENTITY } from '@neon-veil/shared';

export interface WebAppConfig {
  appTitle: string;
  apiBaseUrl: string;
  wsBaseUrl: string;
  debugOverlay: boolean;
}

const DEFAULT_API_BASE = import.meta.env.DEV
  ? 'http://127.0.0.1:8000/api/v1'
  : '/api/v1';

export const webConfig: WebAppConfig = {
  appTitle: import.meta.env.VITE_APP_TITLE || GAME_IDENTITY.title,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE,
  wsBaseUrl: import.meta.env.VITE_WS_BASE_URL || '',
  debugOverlay: import.meta.env.VITE_GAME_DEBUG_OVERLAY === 'true',
};
