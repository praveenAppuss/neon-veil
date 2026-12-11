import { GAME_IDENTITY } from '@neon-veil/shared';

export interface WebAppConfig {
  appTitle: string;
  apiBaseUrl: string;
  debugOverlay: boolean;
}

export const webConfig: WebAppConfig = {
  appTitle: import.meta.env.VITE_APP_TITLE || GAME_IDENTITY.title,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1',
  debugOverlay: import.meta.env.VITE_GAME_DEBUG_OVERLAY === 'true',
};
