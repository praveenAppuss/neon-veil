import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES, DISTRICT_METADATA } from '@neon-veil/shared';
import { GameBridge } from '../../../packages/game/src/bridge/GameBridge';
import { createAppStore } from '../src/app/store';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { PlayPage } from '../src/pages/PlayPage';

const mocks = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  resizeMock: vi.fn(),
  capturedBridge: null as GameBridge | null,
}));

vi.mock('@neon-veil/game', () => ({
  GameBridge,
  createNeonVeilGame: vi.fn((options: { bridge?: GameBridge }) => {
    const bridge = options.bridge ?? new GameBridge();
    mocks.capturedBridge = bridge;
    return {
      game: {},
      bridge,
      resize: mocks.resizeMock,
      destroy: mocks.destroyMock,
    };
  }),
}));

describe('Combat HUD and Game Over flow', () => {
  beforeEach(() => {
    mocks.destroyMock.mockClear();
    mocks.capturedBridge = null;
  });

  it('updates health, weapon, ammo, reload state, nearby threats, and supports restart after death', () => {
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/play']}>
          <Routes>
            <Route path="/play" element={<PlayPage />} />
            <Route path="/menu" element={<MainMenuPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_COMBAT_HUD_UPDATED, {
        health: { hp: 28, maxHp: 100, isDead: false, isInvulnerable: true },
        weapon: {
          weaponId: 'assault_rifle',
          weaponName: 'VX-9 Carbine',
          slotNumber: 2,
          ammoInMag: 14,
          magSize: 30,
          reserveAmmo: 150,
          isReloading: true,
          reloadProgress: 0.4,
        },
        enemies: { nearbyCount: 3, totalAlive: 5, defeatedCount: 1 },
      });
    });

    expect(screen.getByTestId('hud-health-value')).toHaveTextContent('28 / 100');
    expect(screen.getByTestId('hud-weapon-name')).toHaveTextContent('VX-9 Carbine');
    expect(screen.getByTestId('hud-ammo-value')).toHaveTextContent('14 / 150');
    expect(screen.getByTestId('hud-reloading-badge')).toBeInTheDocument();
    expect(screen.getByTestId('hud-nearby-enemies')).toHaveTextContent('3');

    const restartSpy = vi.fn();
    mocks.capturedBridge?.on(BRIDGE_EVENT_NAMES.UI_RESTART_DISTRICT, restartSpy);

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_PLAYER_DIED, {
        districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
        enemiesDefeated: 2,
      });
    });

    expect(screen.getByTestId('mission-failure-overlay')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /mission failed/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pause game/i })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /^retry$/i }));
    expect(restartSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mission-failure-overlay')).not.toBeInTheDocument();
  });
});
