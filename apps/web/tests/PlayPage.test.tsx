import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES, DISTRICT_METADATA, SCENE_KEYS } from '@neon-veil/shared';
import { GameBridge } from '../../../packages/game/src/bridge/GameBridge';
import { createAppStore } from '../src/app/store';
import { IntroPage } from '../src/pages/IntroPage';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { PlayPage } from '../src/pages/PlayPage';

const mocks = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  resizeMock: vi.fn(),
  capturedBridge: null as GameBridge | null,
  capturedInitialScene: null as string | null,
}));

vi.mock('@neon-veil/game', () => ({
  GameBridge,
  createNeonVeilGame: vi.fn(
    (options: { bridge?: GameBridge; initialScene?: string }) => {
      const bridge = options.bridge ?? new GameBridge();
      mocks.capturedBridge = bridge;
      mocks.capturedInitialScene = options.initialScene ?? null;
      return {
        game: {},
        bridge,
        resize: mocks.resizeMock,
        destroy: mocks.destroyMock,
      };
    },
  ),
}));

describe('PlayPage and Forgotten District flow', () => {
  beforeEach(() => {
    mocks.destroyMock.mockClear();
    mocks.resizeMock.mockClear();
    mocks.capturedBridge = null;
    mocks.capturedInitialScene = null;
  });

  it('navigates from Story Introduction to Forgotten District, toggles pause menu once, and returns to Main Menu', () => {
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/intro']}>
          <Routes>
            <Route path="/intro" element={<IntroPage />} />
            <Route path="/play" element={<PlayPage />} />
            <Route path="/menu" element={<MainMenuPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    expect(mocks.capturedInitialScene).toBe(SCENE_KEYS.FORGOTTEN_DISTRICT);
    expect(screen.getByText(DISTRICT_METADATA.FORGOTTEN_DISTRICT.name)).toBeInTheDocument();
    expect(screen.getByTestId('hud-health-value')).toHaveTextContent('100 / 100');

    const pauseSpy = vi.fn();
    mocks.capturedBridge?.on(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, pauseSpy);

    // Trigger HUD Pause button -> emits UI_SET_PAUSED { paused: true }
    fireEvent.click(screen.getByRole('button', { name: /pause game/i }));
    expect(pauseSpy).toHaveBeenCalledWith({ paused: true });

    // Phaser acknowledges pause -> renders single PauseMenuOverlay
    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, {
        paused: true,
        source: 'ui',
      });
    });

    expect(screen.getAllByTestId('pause-menu-overlay')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: /game paused/i })).toBeInTheDocument();

    // Resume emits UI_SET_PAUSED { paused: false }
    fireEvent.click(screen.getByRole('button', { name: /^resume$/i }));
    expect(pauseSpy).toHaveBeenCalledWith({ paused: false });

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, {
        paused: false,
        source: 'ui',
      });
    });
    expect(screen.queryByTestId('pause-menu-overlay')).not.toBeInTheDocument();

    // Re-open pause menu and exit to Main Menu -> destroys Phaser instance cleanly
    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, {
        paused: true,
        source: 'keyboard',
      });
    });
    fireEvent.click(screen.getByRole('button', { name: /main menu/i }));

    expect(screen.getByRole('navigation', { name: /main game menu/i })).toBeInTheDocument();
    expect(mocks.destroyMock).toHaveBeenCalledTimes(1);
  });
});
