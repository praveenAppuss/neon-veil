import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import { GameBridge } from '../../../packages/game/src/bridge/GameBridge';
import { createAppStore } from '../src/app/store';
import { PhaserCanvas } from '../src/features/game/PhaserCanvas';

const mocks = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  resizeMock: vi.fn(),
  capturedBridge: null as { emit: (event: string, payload: unknown) => void } | null,
}));

vi.mock('@neon-veil/game', () => ({
  GameBridge,
  createNeonVeilGame: vi.fn((options: { bridge?: GameBridge }) => {
    const bridge = options.bridge ?? new GameBridge();
    mocks.capturedBridge = bridge as unknown as { emit: (event: string, payload: unknown) => void };
    return {
      game: {},
      bridge,
      resize: mocks.resizeMock,
      destroy: mocks.destroyMock,
    };
  }),
}));

describe('PhaserCanvas integration', () => {
  it('mounts Phaser container, updates Redux via GameBridge, and cleans up on unmount', () => {
    const store = createAppStore();

    const { unmount } = render(
      <Provider store={store}>
        <PhaserCanvas />
      </Provider>,
    );

    expect(screen.getByTestId('phaser-canvas-container')).toBeInTheDocument();
    expect(store.getState().gameShell.engineStatus).toBe('booting');

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS, {
        progress: 0.5,
        currentAsset: 'core-shell',
      });
    });
    expect(store.getState().gameShell.engineStatus).toBe('preloading');
    expect(store.getState().gameShell.preloadProgress).toBe(0.5);

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.ENGINE_READY, {
        activeScene: SCENE_KEYS.MAIN_MENU,
        status: 'ready',
      });
    });
    expect(store.getState().gameShell.engineStatus).toBe('ready');
    expect(store.getState().gameShell.activeScene).toBe(SCENE_KEYS.MAIN_MENU);
    expect(screen.getByText(`Active Scene: ${SCENE_KEYS.MAIN_MENU}`)).toBeInTheDocument();

    unmount();
    expect(mocks.destroyMock).toHaveBeenCalledTimes(1);
    expect(store.getState().gameShell.engineStatus).toBe('idle');
  });
});
