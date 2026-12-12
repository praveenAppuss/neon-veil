import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { computeLevelProgress, computePlayerAttributes } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { recordMissionCompletionLocal } from '../src/features/progression/progressionSlice';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { ProgressionPage } from '../src/pages/ProgressionPage';

const serviceMocks = vi.hoisted(() => ({
  loginAccount: vi.fn(),
  fetchBackendProgression: vi.fn(),
  purchaseUpgradeOnBackend: vi.fn(),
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
  purchaseUpgradeOnBackend: serviceMocks.purchaseUpgradeOnBackend,
}));

describe('ProgressionPage and SkillTree', () => {
  beforeEach(() => {
    window.localStorage.clear();
    serviceMocks.loginAccount.mockReset();
    serviceMocks.fetchBackendProgression.mockReset();
    serviceMocks.purchaseUpgradeOnBackend.mockReset();
  });

  it('opens from Main Menu, displays stats, purchases skill upgrades, and enforces point limits', async () => {
    const store = createAppStore();

    // Grant 650 XP -> Level 3 (2 Upgrade Points)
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
          waveBonusXp: 250,
          totalXpEarned: 650,
          enemiesEliminated: 6,
        },
        totalPlayerXp: 650,
        levelProgress: computeLevelProgress(650),
        rewardClaimId: 'claim-dash-1',
      }),
    );

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/progression" element={<ProgressionPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /03.*progression/i }));

    expect(screen.getByTestId('profile-level')).toHaveTextContent('3');
    expect(screen.getByTestId('profile-upgrade-points')).toHaveTextContent('2');
    expect(screen.getByTestId('profile-missions-completed')).toHaveTextContent('1');
    expect(screen.getByTestId('profile-eliminations')).toHaveTextContent('6');
    expect(screen.getByTestId('stat-max-health')).toHaveTextContent('100 HP');

    // Purchase Health Boost (+20 HP)
    fireEvent.click(screen.getByTestId('skill-node-health_boost'));
    fireEvent.click(screen.getByRole('button', { name: /confirm upgrade/i }));

    await waitFor(() => {
      expect(screen.getByTestId('stat-max-health')).toHaveTextContent('120 HP');
    });
    expect(screen.getByTestId('profile-upgrade-points')).toHaveTextContent('1');

    // Purchase Critical Strike (+6% Crit Chance)
    fireEvent.click(screen.getByTestId('skill-node-critical_strike'));
    fireEvent.click(screen.getByRole('button', { name: /confirm upgrade/i }));

    await waitFor(() => {
      expect(screen.getByTestId('stat-crit-chance')).toHaveTextContent('6%');
    });
    expect(screen.getByTestId('profile-upgrade-points')).toHaveTextContent('0');

    // With 0 points remaining, purchasing another node is blocked
    fireEvent.click(screen.getByTestId('skill-node-tactical_speed'));
    expect(screen.getByRole('button', { name: /need 1 upgrade point/i })).toBeDisabled();
  });

  it('restores cloud progression on login and validates upgrades via backend', async () => {
    const cloudSkills = {
      health_boost: 1,
      combat_damage: 1,
      tactical_speed: 0,
      advanced_reload: 0,
      critical_strike: 0,
      defensive_armor: 0,
    };
    const upgradedSkills = { ...cloudSkills, tactical_speed: 1 };

    serviceMocks.loginAccount.mockResolvedValue({
      access_token: 'mock-jwt',
      token_type: 'bearer',
      user: { id: 1, username: 'kaelen_voss', email: 'kaelen@neonveil.local' },
    });
    serviceMocks.fetchBackendProgression.mockResolvedValue({
      totalXp: 650,
      level: 3,
      currentLevelXp: 130,
      xpForNextLevel: 440,
      upgradePoints: 1,
      skillLevels: cloudSkills,
      attributes: computePlayerAttributes(cloudSkills),
      completedMissionIds: ['mission-01-signal-breach'],
      currentMissionId: 'mission-02-veil-lockdown',
      missionsCompletedCount: 1,
      totalEliminations: 6,
    });
    serviceMocks.purchaseUpgradeOnBackend.mockResolvedValue({
      totalXp: 650,
      level: 3,
      currentLevelXp: 130,
      xpForNextLevel: 440,
      upgradePoints: 0,
      skillLevels: upgradedSkills,
      attributes: computePlayerAttributes(upgradedSkills),
      completedMissionIds: ['mission-01-signal-breach'],
      currentMissionId: 'mission-02-veil-lockdown',
      missionsCompletedCount: 1,
      totalEliminations: 6,
    });

    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/progression']}>
          <Routes>
            <Route path="/progression" element={<ProgressionPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.change(screen.getByPlaceholderText('Username'), { target: { value: 'kaelen_voss' } });
    fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'Password99!' } });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/cloud sync active: kaelen_voss/i)).toBeInTheDocument();
    });
    expect(screen.getByTestId('stat-max-health')).toHaveTextContent('120 HP');
    expect(screen.getByTestId('stat-damage-mult')).toHaveTextContent('110%');

    fireEvent.click(screen.getByTestId('skill-node-tactical_speed'));
    fireEvent.click(screen.getByRole('button', { name: /confirm upgrade/i }));

    await waitFor(() => {
      expect(screen.getByTestId('stat-speed-mult')).toHaveTextContent('108%');
    });
    expect(serviceMocks.purchaseUpgradeOnBackend).toHaveBeenCalledWith('tactical_speed');
  });
});
