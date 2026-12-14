import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../src/app/store';
import {
  DEFAULT_PROGRESSION,
  loginAndSyncProgression,
} from '../src/features/progression/progressionSlice';
import { AdminSecurityPage } from '../src/pages/AdminSecurityPage';
import { LeaderboardPage } from '../src/pages/LeaderboardPage';
import * as adminService from '../src/services/adminSecurityService';
import * as achvService from '../src/services/achievementService';

describe('Stage 16 Competitive Leaderboard & Restricted Admin Moderation UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('blocks normal players from Admin Security Dashboard and permits verified admins to moderate', async () => {
    const overviewSpy = vi.spyOn(adminService, 'fetchAdminSecurityOverview');

    // 1. Standard player denied cleanly without firing overview API call
    const playerStore = createAppStore();
    playerStore.dispatch(
      loginAndSyncProgression.fulfilled(
        {
          user: { id: 12, username: 'kaelen', email: 'k@nv.io', role: 'player' },
          snapshot: DEFAULT_PROGRESSION,
        },
        'req-player',
        { username: 'kaelen', password: 'secret' },
      ),
    );

    const { unmount } = render(
      <Provider store={playerStore}>
        <MemoryRouter initialEntries={['/admin/security']}>
          <Routes>
            <Route path="/admin/security" element={<AdminSecurityPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByTestId('admin-access-denied')).toBeInTheDocument();
    expect(overviewSpy).not.toHaveBeenCalled();
    unmount();

    // 2. Administrator user inspects events, restricts user, and lifts restriction
    overviewSpy.mockResolvedValue({
      totalSecurityEvents: 4,
      flaggedMatchesCount: 1,
      restrictedAccountsCount: 1,
      securityEvents: [
        {
          id: 9,
          userId: 12,
          profileKey: 'user:12',
          eventType: 'IMPOSSIBLE_MOVEMENT_SPEED',
          severity: 'high',
          suspicionPoints: 35,
          actionTaken: 'logged',
          details: {},
          createdAt: '2026-12-14T15:00:00Z',
        },
      ],
      restrictedAccounts: [
        {
          userId: 12,
          username: 'kaelen',
          role: 'player',
          restrictedUntil: '2026-12-14T16:00:00Z',
          restrictionReason: 'Teleport anomaly',
          recentSuspicionScore: 110,
        },
      ],
      matchAudits: [],
      moderationActions: [],
    });
    const liftSpy = vi.spyOn(adminService, 'liftPlayerRestriction').mockResolvedValueOnce({
      userId: 12,
      username: 'kaelen',
      role: 'player',
      restrictedUntil: null,
      restrictionReason: null,
      recentSuspicionScore: 110,
    });
    const restrictSpy = vi.spyOn(adminService, 'restrictPlayerAccount').mockResolvedValueOnce({
      userId: 14,
      username: 'rogue_unit',
      role: 'player',
      restrictedUntil: '2026-12-14T17:00:00Z',
      restrictionReason: 'Repeated damage cap abuse',
      recentSuspicionScore: 70,
    });

    const adminStore = createAppStore();
    adminStore.dispatch(
      loginAndSyncProgression.fulfilled(
        {
          user: { id: 1, username: 'overseer', email: 'admin@nv.io', role: 'admin' },
          snapshot: DEFAULT_PROGRESSION,
        },
        'req-admin',
        { username: 'overseer', password: 'secret' },
      ),
    );

    render(
      <Provider store={adminStore}>
        <MemoryRouter initialEntries={['/admin/security']}>
          <Routes>
            <Route path="/admin/security" element={<AdminSecurityPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('admin-kpi-events')).toHaveTextContent('4');
    });
    expect(screen.getByTestId('admin-security-events-table')).toHaveTextContent(
      'IMPOSSIBLE_MOVEMENT_SPEED',
    );

    fireEvent.click(screen.getByTestId('admin-lift-btn-12'));
    await waitFor(() => {
      expect(liftSpy).toHaveBeenCalledWith({
        target_user_id: 12,
        reason: 'Manual admin review clearance.',
      });
    });

    fireEvent.change(screen.getByTestId('admin-target-uid-input'), { target: { value: '14' } });
    fireEvent.change(screen.getByTestId('admin-reason-input'), {
      target: { value: 'Repeated damage cap abuse' },
    });
    fireEvent.click(screen.getByTestId('admin-apply-restrict-btn'));

    await waitFor(() => {
      expect(restrictSpy).toHaveBeenCalledWith({
        target_user_id: 14,
        duration_minutes: 60,
        reason: 'Repeated damage cap abuse',
      });
    });
  });

  it('renders competitive season banner, tier filters, and awaiting state in LeaderboardPage', async () => {
    vi.spyOn(achvService, 'fetchGlobalLeaderboardFromBackend').mockResolvedValue({
      category: 'competitive_rating',
      categoryLabel: 'Competitive Ranking',
      metricLabel: 'Rating (MMR)',
      available: true,
      unavailableReason: null,
      page: 1,
      pageSize: 10,
      totalPlayers: 0,
      totalPages: 1,
      entries: [],
      currentPlayer: null,
      awaitingMatchIntegration: true,
      season: {
        seasonNumber: 1,
        code: 'S1-SIGNAL-ZERO',
        title: 'Season 1: Signal Zero',
        isActive: true,
        baseRating: 1000,
        ratingFloor: 400,
        startsAt: '2026-12-14T00:00:00Z',
        endsAt: null,
      },
    });

    const store = createAppStore();
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/leaderboard']}>
          <Routes>
            <Route path="/leaderboard" element={<LeaderboardPage />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByTestId('lb-category-competitive_rating'));

    await waitFor(() => {
      expect(screen.getByTestId('lb-competitive-season-banner')).toHaveTextContent(
        'Season 1: Signal Zero',
      );
      expect(screen.getByTestId('lb-empty-state')).toHaveTextContent(
        'Awaiting verified server competitive match results',
      );
    });
  });
});
