import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeLevelProgress,
  computePlayerAttributes,
  createDefaultSkillLevels,
} from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { GameHudOverlay } from '../src/features/game/GameHudOverlay';
import { MissionResultOverlay } from '../src/features/game/MissionResultOverlay';
import { INITIAL_COMBAT_HUD } from '../src/features/game/gameShellSlice';
import {
  loginAndSyncProgression,
  recordMissionCompletionLocal,
} from '../src/features/progression/progressionSlice';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { WorldMapPage } from '../src/pages/WorldMapPage';

const serviceMocks = vi.hoisted(() => ({
  loginAccount: vi.fn(),
  fetchBackendProgression: vi.fn(),
  selectWorldTargetOnBackend: vi.fn(),
}));

vi.mock('../src/services/authService', () => ({
  loginAccount: serviceMocks.loginAccount,
  registerAccount: vi.fn(),
  fetchCurrentUser: vi.fn(),
  logoutSession: vi.fn(),
}));

vi.mock('../src/services/progressionService', () => ({
  fetchBackendProgression: serviceMocks.fetchBackendProgression,
  syncMissionCompletionToBackend: vi.fn(),
  purchaseUpgradeOnBackend: vi.fn(),
  equipWeaponOnBackend: vi.fn(),
  purchaseWeaponUpgradeOnBackend: vi.fn(),
  selectWorldTargetOnBackend: serviceMocks.selectWorldTargetOnBackend,
}));

describe('Stage 9 World Map, Environment Selection & Mission Progression', () => {
  beforeEach(() => {
    window.localStorage.clear();
    serviceMocks.loginAccount.mockReset();
    serviceMocks.fetchBackendProgression.mockReset();
    serviceMocks.selectWorldTargetOnBackend.mockReset();
  });

  it('navigates from Main Menu to World Map, renders 5 environments, unlocks sectors after completion, and supports optional mission & replay deployment', async () => {
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/world" element={<WorldMapPage />} />
            <Route path="/play" element={<div data-testid="deployed-play-route">PLAYING</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /WORLD MAP/i }));
    await waitFor(() => {
      expect(screen.getByText(/WORLD EXPLORATION \(1 \/ 5 SECTORS ONLINE\)/i)).toBeTruthy();
    });

    // Inspect locked Underground Sector
    fireEvent.click(screen.getByTestId('env-card-underground_sector'));
    expect(screen.getByTestId('locked-environment-banner')).toBeTruthy();

    // Complete Mission 01 -> unlocks Underground Sector & its 2 missions
    store.dispatch(
      recordMissionCompletionLocal({
        missionId: 'mission-01-signal-breach',
        missionTitle: 'MISSION 01: SIGNAL BREACH',
        nextMissionId: 'mission-02-veil-lockdown',
        objectivesCompleted: 5,
        totalObjectives: 5,
        rewards: {
          baseMissionXp: 250,
          eliminationXp: 150,
          waveBonusXp: 100,
          totalXpEarned: 500,
          enemiesEliminated: 6,
        },
        totalPlayerXp: 500,
        levelProgress: computeLevelProgress(500),
        rewardClaimId: 'world-ui-claim-01',
      }),
    );

    await waitFor(() => {
      expect(screen.getByText(/WORLD EXPLORATION \(2 \/ 5 SECTORS ONLINE\)/i)).toBeTruthy();
    });

    // Check Replay status on Neon City Mission 01
    fireEvent.click(screen.getByTestId('env-card-neon_city'));
    expect(screen.getByTestId('mission-card-mission-01-signal-breach').textContent).toContain(
      'Completed (1x)',
    );
    expect(screen.getByTestId('deploy-mission-mission-01-signal-breach').textContent).toContain(
      'Replay Mission',
    );

    // Select Underground Sector & deploy optional Side Op: Coolant Purge
    fireEvent.click(screen.getByTestId('env-card-underground_sector'));
    fireEvent.click(screen.getByTestId('deploy-mission-mission-04-coolant-purge'));

    await waitFor(() => {
      expect(screen.getByTestId('deployed-play-route')).toBeTruthy();
    });
    expect(store.getState().progression.currentEnvironmentId).toBe('underground_sector');
    expect(store.getState().progression.currentMissionId).toBe('mission-04-coolant-purge');
  });

  it('syncs world selection with backend when signed in and renders HUD environmental events & unlock banners', async () => {
    const baseSnapshot = {
      totalXp: 500,
      level: 3,
      currentLevelXp: 0,
      xpForNextLevel: 440,
      upgradePoints: 2,
      skillLevels: createDefaultSkillLevels(),
      attributes: computePlayerAttributes(createDefaultSkillLevels()),
      completedMissionIds: ['mission-01-signal-breach'],
      currentMissionId: 'mission-02-veil-lockdown',
      missionsCompletedCount: 1,
      totalEliminations: 6,
      weaponCredits: 190,
      ownedWeaponIds: ['pistol', 'assault_rifle', 'energy_weapon'] as const,
      equippedLoadout: ['pistol', 'assault_rifle', 'energy_weapon'] as const,
      weaponUpgrades: {},
      weaponUnlockHistory: [],
      currentEnvironmentId: 'neon_city' as const,
      unlockedEnvironmentIds: ['neon_city', 'underground_sector'] as const,
      unlockedMissionIds: [
        'mission-01-signal-breach',
        'mission-02-veil-lockdown',
        'mission-03-sublevel-tap',
        'mission-04-coolant-purge',
      ],
      missionResults: {},
    };

    serviceMocks.loginAccount.mockResolvedValue({
      accessToken: 'jwt-world-token',
      user: { id: 4, username: 'vanguard', email: 'vanguard@neonveil.local', isActive: true },
    });
    serviceMocks.fetchBackendProgression.mockResolvedValue({
      ...baseSnapshot,
      ownedWeaponIds: [...baseSnapshot.ownedWeaponIds],
      equippedLoadout: [...baseSnapshot.equippedLoadout],
      unlockedEnvironmentIds: [...baseSnapshot.unlockedEnvironmentIds],
    });
    serviceMocks.selectWorldTargetOnBackend.mockResolvedValue({
      ...baseSnapshot,
      ownedWeaponIds: [...baseSnapshot.ownedWeaponIds],
      equippedLoadout: [...baseSnapshot.equippedLoadout],
      unlockedEnvironmentIds: [...baseSnapshot.unlockedEnvironmentIds],
      currentEnvironmentId: 'underground_sector',
      currentMissionId: 'mission-03-sublevel-tap',
    });

    const store = createAppStore();
    await store.dispatch(
      loginAndSyncProgression({ username: 'vanguard', password: 'StrongPassword9!' }),
    );

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/world']}>
          <Routes>
            <Route path="/world" element={<WorldMapPage />} />
            <Route path="/play" element={<div data-testid="cloud-deployed">PLAYING</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('world-node-underground_sector'));
    fireEvent.click(screen.getByTestId('deploy-mission-mission-03-sublevel-tap'));

    await waitFor(() => {
      expect(serviceMocks.selectWorldTargetOnBackend).toHaveBeenCalledWith({
        environment_id: 'underground_sector',
        mission_id: 'mission-03-sublevel-tap',
      });
    });

    render(
      <div>
        <GameHudOverlay
          districtName="UNDERGROUND SECTOR"
          sectorLabel="SUB-LEVEL 04 // COOLANT MAINTENANCE TUNNELS"
          combatHud={INITIAL_COMBAT_HUD}
          mission={null}
          playerLevel={3}
          savedTotalXp={500}
          upgradePoints={2}
          levelUpEvent={null}
          environmentEvent={{
            kind: 'hazard_damage',
            label: 'CRYO-COOLANT SPILL',
            damageApplied: 10,
          }}
          isPaused={false}
          isEnded={false}
          onPauseClick={() => {}}
        />
        <MissionResultOverlay
          completed={{
            missionId: 'mission-01-signal-breach',
            missionTitle: 'MISSION 01: SIGNAL BREACH',
            nextMissionId: 'mission-02-veil-lockdown',
            objectivesCompleted: 5,
            totalObjectives: 5,
            rewards: {
              baseMissionXp: 250,
              eliminationXp: 150,
              waveBonusXp: 100,
              totalXpEarned: 500,
              enemiesEliminated: 6,
            },
            totalPlayerXp: 500,
            levelProgress: computeLevelProgress(500),
            rewardClaimId: 'claim-env-banner',
          }}
          failed={null}
          agentLevel={3}
          upgradePoints={2}
          unlockedEnvironmentIds={['underground_sector']}
          onContinueNextMission={() => {}}
          onReplayOrRetry={() => {}}
          onOpenWorldMap={() => {}}
          onOpenSkills={() => {}}
          onMainMenu={() => {}}
        />
      </div>,
    );

    expect(screen.getByTestId('hud-environment-event').textContent).toContain(
      'HAZARD: CRYO-COOLANT SPILL (-10 HP)',
    );
    expect(screen.getByTestId('mission-environment-unlock-banner').textContent).toContain(
      'UNDERGROUND SECTOR',
    );
  });
});
