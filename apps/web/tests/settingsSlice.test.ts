import { beforeEach, describe, expect, it } from 'vitest';
import settingsReducer, {
  DEFAULT_GAME_SETTINGS,
  SETTINGS_STORAGE_KEY,
  loadPersistedSettings,
  resetSettings,
  setFullscreenPreferred,
  setGraphicsQuality,
  setMasterVolume,
  setMusicVolume,
  setSfxVolume,
} from '../src/features/settings/settingsSlice';

describe('settingsSlice', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('clamps audio volumes and persists updates to localStorage', () => {
    let state = settingsReducer(DEFAULT_GAME_SETTINGS, setMasterVolume(135));
    expect(state.masterVolume).toBe(100);

    state = settingsReducer(state, setMusicVolume(-10));
    expect(state.musicVolume).toBe(0);

    state = settingsReducer(state, setSfxVolume(42.6));
    expect(state.sfxVolume).toBe(43);

    state = settingsReducer(state, setGraphicsQuality('ultra'));
    expect(state.graphicsQuality).toBe('ultra');

    state = settingsReducer(state, setFullscreenPreferred(true));
    expect(state.fullscreenPreferred).toBe(true);

    const restored = loadPersistedSettings();
    expect(restored).toEqual(state);
  });

  it('falls back to defaults on corrupted storage and resets cleanly', () => {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, '{bad-json');
    expect(loadPersistedSettings()).toEqual(DEFAULT_GAME_SETTINGS);

    const modified = settingsReducer(DEFAULT_GAME_SETTINGS, setMasterVolume(25));
    const reset = settingsReducer(modified, resetSettings());
    expect(reset).toEqual(DEFAULT_GAME_SETTINGS);
  });
});
