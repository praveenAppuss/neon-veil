import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES } from '@neon-veil/shared';
import { GameBridge } from '../../../packages/game/src/bridge/GameBridge';
import { createAppStore } from '../src/app/store';
import progressionReducer, {
  PROGRESSION_STORAGE_KEY,
  loadPersistedProgression,
  recordMissionCompletionLocal,
  resetProgression,
} from '../src/features/progression/progressionSlice';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { PlayPage } from '../src/pages/PlayPage';

const mocks = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  resizeMock: vi.fn(),
  capturedBridge: null as GameBridge | null,
}));

vi.mock('../src/services/progressionService', () => ({
  fetchBackendProgression: vi.fn(async () => {
    throw new Error('offline');
  }),
  syncMissionCompletionToBackend: vi.fn(async () => {
    throw new Error('offline');
  }),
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

describe('progressionSlice', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists non-sensitive mission XP, level, and completed mission IDs locally', () => {
    const state = progressionReducer(
      undefined,
      recordMissionCompletionLocal({
        missionId: 'mission-01-signal-breach',
        missionTitle: 'MISSION 01: SIGNAL BREACH',
        nextMissionId: 'mission-02-veil-lockdown',
        objectivesCompleted: 5,
        totalObjectives: 5,
        rewards: {
          baseMissionXp: 250,
          eliminationXp: 150,
          waveBonusXp: 250,
          totalXpEarned: 650,
          enemiesEliminated: 6,
        },
        totalPlayerXp: 650,
      }),
    );

    expect(state.totalXp).toBe(650);
    expect(state.level).toBe(3);
    expect(state.completedMissionIds).toEqual(['mission-01-signal-breach']);
    expect(state.currentMissionId).toBe('mission-02-veil-lockdown');

    const restored = loadPersistedProgression();
    expect(restored.totalXp).toBe(650);
    expect(restored.currentMissionId).toBe('mission-02-veil-lockdown');

    const reset = progressionReducer(state, resetProgression());
    expect(reset.totalXp).toBe(0);
    expect(JSON.parse(window.localStorage.getItem(PROGRESSION_STORAGE_KEY)!).totalXp).toBe(0);
  });
});

describe('Mission HUD, completion screen, and Continue progression', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.capturedBridge = null;
  });

  it('displays mission objectives, wave status, completion rewards, and unlocks CONTINUE on Main Menu', async () => {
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
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_UPDATED, {
        missionId: 'mission-01-signal-breach',
        missionTitle: 'MISSION 01: SIGNAL BREACH',
        missionDescription: 'Secure Sector 01.',
        nextMissionId: 'mission-02-veil-lockdown',
        status: 'active',
        failureReason: null,
        objectives: [
          {
            id: 'obj-1',
            type: 'reach_location',
            label: 'Reach West Checkpoint Plaza',
            current: 1,
            target: 1,
            completed: true,
          },
          {
            id: 'obj-2',
            type: 'eliminate',
            label: 'Eliminate Syndicate Units',
            current: 3,
            target: 6,
            completed: false,
          },
        ],
        wave: {
          currentWave: 2,
          totalWaves: 3,
          status: 'active',
          enemiesRemainingInWave: 2,
          intermissionSecondsRemaining: 0,
        },
        xpEarned: 125,
        totalPlayerXp: 125,
        latestNotification: {
          id: 'notif-1',
          title: 'OBJECTIVE COMPLETE',
          message: 'Reach West Checkpoint Plaza',
          tone: 'emerald',
        },
      });
    });

    expect(screen.getByTestId('hud-mission-title')).toHaveTextContent('MISSION 01: SIGNAL BREACH');
    expect(screen.getByTestId('hud-wave-status')).toHaveTextContent('Wave 2/3');
    expect(screen.getByTestId('hud-player-xp')).toHaveTextContent('LVL 1 // 125 XP');
    expect(screen.getByTestId('hud-mission-notification')).toHaveTextContent('OBJECTIVE COMPLETE');

    const startMissionSpy = vi.fn();
    mocks.capturedBridge?.on(BRIDGE_EVENT_NAMES.UI_START_MISSION, startMissionSpy);

    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_COMPLETED, {
        missionId: 'mission-01-signal-breach',
        missionTitle: 'MISSION 01: SIGNAL BREACH',
        nextMissionId: 'mission-02-veil-lockdown',
        objectivesCompleted: 5,
        totalObjectives: 5,
        rewards: {
          baseMissionXp: 250,
          eliminationXp: 150,
          waveBonusXp: 250,
          totalXpEarned: 650,
          enemiesEliminated: 6,
        },
        totalPlayerXp: 650,
      });
    });

    expect(screen.getByTestId('mission-success-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('mission-earned-xp')).toHaveTextContent('+650 XP');

    // Continue dispatches next mission start
    fireEvent.click(screen.getByRole('button', { name: /^continue$/i }));
    expect(startMissionSpy).toHaveBeenCalledWith({ missionId: 'mission-02-veil-lockdown' });

    // Trigger completion again and return to Main Menu -> CONTINUE is now enabled!
    act(() => {
      mocks.capturedBridge?.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_COMPLETED, {
        missionId: 'mission-02-veil-lockdown',
        missionTitle: 'MISSION 02: VEIL LOCKDOWN',
        nextMissionId: null,
        objectivesCompleted: 5,
        totalObjectives: 5,
        rewards: {
          baseMissionXp: 400,
          eliminationXp: 240,
          waveBonusXp: 325,
          totalXpEarned: 965,
          enemiesEliminated: 8,
        },
        totalPlayerXp: 1615,
      });
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /main menu/i }));
    });
    expect(screen.getByRole('button', { name: /continue/i })).toBeEnabled();
  });
});
