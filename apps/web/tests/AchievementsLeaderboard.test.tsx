import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AchievementClaimResponse,
  LeaderboardResponse,
  PlayerAchievementsResponse,
} from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { pushAchievementNotifications } from '../src/features/achievements/achievementsSlice';
import { AchievementsPage } from '../src/pages/AchievementsPage';
import { LeaderboardPage } from '../src/pages/LeaderboardPage';
import { MainMenuPage } from '../src/pages/MainMenuPage';

const serviceMocks = vi.hoisted(() => ({
  fetchAchievements: vi.fn(),
  claimRewards: vi.fn(),
  fetchLeaderboard: vi.fn(),
}));

vi.mock('../src/services/achievementService', () => ({
  fetchPlayerAchievementsFromBackend: serviceMocks.fetchAchievements,
  claimAchievementRewardsOnBackend: serviceMocks.claimRewards,
  fetchGlobalLeaderboardFromBackend: serviceMocks.fetchLeaderboard,
}));

function buildSampleAchievementsResponse(): PlayerAchievementsResponse {
  return {
    totalCount: 2,
    unlockedCount: 1,
    completionPercent: 50,
    totalAchievementXpEarned: 0,
    achievements: [
      {
        id: 'first_blood',
        title: 'First Blood',
        description: 'Neutralize your first hostile sentinel in Aethelgard-9.',
        category: 'combat',
        rarity: 'common',
        conditionLabel: 'Eliminate 1 enemy',
        progressValue: 1,
        targetValue: 1,
        progressRatio: 1,
        unlocked: true,
        unlockedAt: '2026-12-14T10:00:00Z',
        xpReward: 50,
        xpRewarded: 0,
        rewardGranted: false,
      },
      {
        id: 'boss_slayer',
        title: 'Boss Slayer',
        description: 'Defeat an apex cybernetic commander in a boss raid.',
        category: 'boss',
        rarity: 'rare',
        conditionLabel: 'Defeat 1 boss',
        progressValue: 0,
        targetValue: 1,
        progressRatio: 0,
        unlocked: false,
        unlockedAt: null,
        xpReward: 250,
        xpRewarded: 0,
        rewardGranted: false,
      },
    ],
    recentUnlocked: [
      {
        id: 'first_blood',
        title: 'First Blood',
        description: 'Neutralize your first hostile sentinel in Aethelgard-9.',
        category: 'combat',
        rarity: 'common',
        conditionLabel: 'Eliminate 1 enemy',
        progressValue: 1,
        targetValue: 1,
        progressRatio: 1,
        unlocked: true,
        unlockedAt: '2026-12-14T10:00:00Z',
        xpReward: 50,
        xpRewarded: 0,
        rewardGranted: false,
      },
    ],
  };
}

describe('Stage 13 Achievements & Global Leaderboard Interfaces', () => {
  beforeEach(() => {
    window.localStorage.clear();
    serviceMocks.fetchAchievements.mockReset();
    serviceMocks.claimRewards.mockReset();
    serviceMocks.fetchLeaderboard.mockReset();
  });

  it('navigates from Main Menu to Achievements, inspects progress & details, filters locked/unlocked, and claims server XP rewards', async () => {
    const sample = buildSampleAchievementsResponse();
    serviceMocks.fetchAchievements.mockResolvedValue(sample);

    const claimResult: AchievementClaimResponse = {
      claimedAchievementIds: ['first_blood'],
      xpGranted: 50,
      newTotalXp: 300,
      newLevel: 2,
      achievements: {
        ...sample,
        totalAchievementXpEarned: 50,
        achievements: [
          { ...sample.achievements[0], xpRewarded: 50, rewardGranted: true },
          sample.achievements[1],
        ],
      },
    };
    serviceMocks.claimRewards.mockResolvedValue(claimResult);

    const store = createAppStore();
    // Simulate authenticated cloud user for backend achievement claim check
    store.dispatch({
      type: 'progression/loginAndSync/fulfilled',
      payload: {
        user: { id: 1, username: 'kaelen_voss', email: 'kaelen@neonveil.local' },
        snapshot: {
          ...store.getState().progression,
          totalXp: 250,
          level: 2,
        },
      },
    });
    store.dispatch(pushAchievementNotifications(sample.recentUnlocked));

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /ACHIEVEMENTS/i }));

    await waitFor(() => {
      expect(screen.getByTestId('achievements-unlocked-count')).toHaveTextContent('1 / 2');
    });

    expect(screen.getByTestId('achievements-mode-badge')).toHaveTextContent(
      'Verified Server Profile',
    );
    expect(screen.getByTestId('achievement-notifications-banner')).toHaveTextContent('First Blood');

    // Click Boss Slayer card and verify detail panel switches
    fireEvent.click(screen.getByTestId('achievement-card-boss_slayer'));
    expect(screen.getByTestId('achievement-detail-panel')).toHaveTextContent('Boss Slayer');
    expect(screen.getByTestId('achievement-detail-panel')).toHaveTextContent('LOCKED');

    // Status filter: locked only hides First Blood
    fireEvent.click(screen.getByTestId('achv-status-locked'));
    expect(screen.queryByTestId('achievement-card-first_blood')).not.toBeInTheDocument();
    expect(screen.getByTestId('achievement-card-boss_slayer')).toBeInTheDocument();

    // Claim unlocked achievement XP -> updates store totalXp
    fireEvent.click(screen.getByTestId('claim-achievement-xp-btn'));
    await waitFor(() => {
      expect(serviceMocks.claimRewards).toHaveBeenCalledTimes(1);
    });
    expect(store.getState().progression.totalXp).toBe(300);
    expect(screen.getByTestId('achievement-notifications-banner')).toHaveTextContent(
      'Claimed +50 Achievement XP.',
    );
  });

  it('loads Global Leaderboard from API, handles category switching, pagination, unavailable category, and API errors', async () => {
    const page1Data: LeaderboardResponse = {
      category: 'total_xp',
      categoryLabel: 'Total XP',
      metricLabel: 'Total XP',
      available: true,
      unavailableReason: null,
      page: 1,
      pageSize: 10,
      totalPlayers: 12,
      totalPages: 2,
      entries: [
        {
          rank: 1,
          username: 'nexus_prime',
          avatarLabel: 'NE',
          level: 8,
          totalXp: 4200,
          missionsCompleted: 14,
          bossesDefeated: 2,
          achievementsUnlocked: 9,
          multiplayerVictories: 0,
          metricValue: 4200,
          isCurrentUser: false,
        },
      ],
      currentPlayer: {
        rank: 12,
        username: 'kaelen_voss',
        avatarLabel: 'KA',
        level: 2,
        totalXp: 300,
        missionsCompleted: 1,
        bossesDefeated: 0,
        achievementsUnlocked: 1,
        multiplayerVictories: 0,
        metricValue: 300,
        isCurrentUser: true,
      },
    };

    const page2Data: LeaderboardResponse = {
      ...page1Data,
      page: 2,
      entries: [page1Data.currentPlayer!],
    };

    const mpUnavailableData: LeaderboardResponse = {
      category: 'multiplayer_victories',
      categoryLabel: 'Multiplayer Victories',
      metricLabel: 'Co-op Wins',
      available: false,
      unavailableReason: 'Multiplayer match results are unavailable until co-op combat launches.',
      page: 1,
      pageSize: 10,
      totalPlayers: 0,
      totalPages: 1,
      entries: [],
      currentPlayer: null,
    };

    serviceMocks.fetchLeaderboard
      .mockResolvedValueOnce(page1Data)
      .mockResolvedValueOnce(page2Data)
      .mockResolvedValueOnce(mpUnavailableData)
      .mockRejectedValueOnce(new Error('Leaderboard API offline'));

    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /LEADERBOARD/i }));

    await waitFor(() => {
      expect(screen.getByTestId('lb-row-nexus_prime')).toBeInTheDocument();
    });
    expect(screen.getByTestId('lb-current-player-card')).toHaveTextContent('#12 — kaelen_voss');
    expect(screen.getByTestId('lb-page-indicator')).toHaveTextContent('Page 1 / 2');

    // Pagination Next -> page 2
    fireEvent.click(screen.getByTestId('lb-next-page'));
    await waitFor(() => {
      expect(screen.getByTestId('lb-row-kaelen_voss')).toBeInTheDocument();
    });
    expect(screen.getByTestId('lb-page-indicator')).toHaveTextContent('Page 2 / 2');

    // Switch to Multiplayer Victories -> renders truthful unavailable message
    fireEvent.click(screen.getByTestId('lb-category-multiplayer_victories'));
    await waitFor(() => {
      expect(screen.getByTestId('lb-unavailable-state')).toHaveTextContent(
        'Multiplayer match results are unavailable',
      );
    });

    // Switch to Bosses Defeated -> triggers rejected call -> shows error banner with retry
    fireEvent.click(screen.getByTestId('lb-category-bosses_defeated'));
    await waitFor(() => {
      expect(screen.getByTestId('lb-error-state')).toHaveTextContent('Leaderboard API offline');
    });
  });
});
