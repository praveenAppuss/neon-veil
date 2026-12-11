import { describe, expect, it } from 'vitest';
import { SCENE_KEYS } from '@neon-veil/shared';
import gameShellReducer, {
  resetEngineState,
  setEngineBooting,
  setEngineError,
  setEngineReady,
  setPreloadProgress,
} from '../src/features/game/gameShellSlice';
import systemReducer, { clearSystemError } from '../src/features/system/systemSlice';

describe('gameShellSlice', () => {
  it('tracks engine boot, preload, ready, error, and reset states', () => {
    let state = gameShellReducer(undefined, setEngineBooting());
    expect(state.engineStatus).toBe('booting');
    expect(state.preloadProgress).toBe(0);

    state = gameShellReducer(state, setPreloadProgress(0.65));
    expect(state.engineStatus).toBe('preloading');
    expect(state.preloadProgress).toBe(0.65);

    state = gameShellReducer(state, setEngineReady(SCENE_KEYS.MAIN_MENU));
    expect(state.engineStatus).toBe('ready');
    expect(state.activeScene).toBe(SCENE_KEYS.MAIN_MENU);
    expect(state.preloadProgress).toBe(1);

    state = gameShellReducer(state, setEngineError('WebGL context lost'));
    expect(state.engineStatus).toBe('error');
    expect(state.lastError).toBe('WebGL context lost');

    state = gameShellReducer(state, resetEngineState());
    expect(state.engineStatus).toBe('idle');
    expect(state.lastError).toBeNull();
  });
});

describe('systemSlice', () => {
  it('clears errors on clearSystemError', () => {
    const initial = {
      apiHealth: null,
      status: 'failed' as const,
      error: 'Connection refused',
    };
    const next = systemReducer(initial, clearSystemError());
    expect(next.error).toBeNull();
  });
});
