import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_AUDIO_CHANNEL_SETTINGS,
  GRAPHICS_QUALITY_OPTIONS,
  type GameSettings,
  type GraphicsQuality,
} from '@neon-veil/shared';

export const SETTINGS_STORAGE_KEY = 'neon_veil_settings_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  masterVolume: DEFAULT_AUDIO_CHANNEL_SETTINGS.masterVolume,
  musicVolume: DEFAULT_AUDIO_CHANNEL_SETTINGS.musicVolume,
  sfxVolume: DEFAULT_AUDIO_CHANNEL_SETTINGS.sfxVolume,
  ambientVolume: DEFAULT_AUDIO_CHANNEL_SETTINGS.ambientVolume,
  muted: false,
  audioEnabled: true,
  fullscreenPreferred: false,
  graphicsQuality: 'high',
  reducedMotion: false,
};

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isValidQuality(value: unknown): value is GraphicsQuality {
  return typeof value === 'string' && (GRAPHICS_QUALITY_OPTIONS as readonly string[]).includes(value);
}

export function loadPersistedSettings(): GameSettings {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_GAME_SETTINGS };
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_GAME_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? clampVolume(parsed.masterVolume)
          : DEFAULT_GAME_SETTINGS.masterVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? clampVolume(parsed.musicVolume)
          : DEFAULT_GAME_SETTINGS.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? clampVolume(parsed.sfxVolume)
          : DEFAULT_GAME_SETTINGS.sfxVolume,
      ambientVolume:
        typeof parsed.ambientVolume === 'number'
          ? clampVolume(parsed.ambientVolume)
          : DEFAULT_GAME_SETTINGS.ambientVolume,
      muted:
        typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_GAME_SETTINGS.muted,
      audioEnabled:
        typeof parsed.audioEnabled === 'boolean'
          ? parsed.audioEnabled
          : DEFAULT_GAME_SETTINGS.audioEnabled,
      fullscreenPreferred:
        typeof parsed.fullscreenPreferred === 'boolean'
          ? parsed.fullscreenPreferred
          : DEFAULT_GAME_SETTINGS.fullscreenPreferred,
      graphicsQuality: isValidQuality(parsed.graphicsQuality)
        ? parsed.graphicsQuality
        : DEFAULT_GAME_SETTINGS.graphicsQuality,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean'
          ? parsed.reducedMotion
          : DEFAULT_GAME_SETTINGS.reducedMotion,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

function persistSettings(settings: GameSettings): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode failures cleanly.
  }
}

export const settingsSlice = createSlice({
  name: 'settings',
  initialState: loadPersistedSettings,
  reducers: {
    setMasterVolume(state, action: PayloadAction<number>) {
      state.masterVolume = clampVolume(action.payload);
      persistSettings(state);
    },
    setMusicVolume(state, action: PayloadAction<number>) {
      state.musicVolume = clampVolume(action.payload);
      persistSettings(state);
    },
    setSfxVolume(state, action: PayloadAction<number>) {
      state.sfxVolume = clampVolume(action.payload);
      persistSettings(state);
    },
    setAmbientVolume(state, action: PayloadAction<number>) {
      state.ambientVolume = clampVolume(action.payload);
      persistSettings(state);
    },
    setMuted(state, action: PayloadAction<boolean>) {
      state.muted = action.payload;
      persistSettings(state);
    },
    toggleMuted(state) {
      state.muted = !state.muted;
      persistSettings(state);
    },
    setAudioEnabled(state, action: PayloadAction<boolean>) {
      state.audioEnabled = action.payload;
      persistSettings(state);
    },
    setFullscreenPreferred(state, action: PayloadAction<boolean>) {
      state.fullscreenPreferred = action.payload;
      persistSettings(state);
    },
    setGraphicsQuality(state, action: PayloadAction<GraphicsQuality>) {
      state.graphicsQuality = action.payload;
      persistSettings(state);
    },
    setReducedMotion(state, action: PayloadAction<boolean>) {
      state.reducedMotion = action.payload;
      persistSettings(state);
    },
    resetSettings() {
      const defaults = { ...DEFAULT_GAME_SETTINGS };
      persistSettings(defaults);
      return defaults;
    },
  },
});

export const {
  setMasterVolume,
  setMusicVolume,
  setSfxVolume,
  setAmbientVolume,
  setMuted,
  toggleMuted,
  setAudioEnabled,
  setFullscreenPreferred,
  setGraphicsQuality,
  setReducedMotion,
  resetSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;
