import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  evaluateLocalAchievementsPreview,
  type AchievementCategory,
  type AchievementClaimResponse,
  type LeaderboardCategoryId,
  type LeaderboardResponse,
  type PlayerAchievementItem,
  type PlayerAchievementsResponse,
  type PlayerProgressionSnapshot,
} from '@neon-veil/shared';
import {
  claimAchievementRewardsOnBackend,
  fetchGlobalLeaderboardFromBackend,
  fetchPlayerAchievementsFromBackend,
} from '../../services/achievementService';
import { applyBackendXpSnapshot } from '../progression/progressionSlice';

export interface AchievementsState {
  achievementsData: PlayerAchievementsResponse | null;
  achievementsLoading: boolean;
  achievementsError: string | null;
  isLocalPreview: boolean;
  selectedCategory: AchievementCategory | 'all';
  selectedStatusFilter: 'all' | 'unlocked' | 'locked';
  claimLoading: boolean;
  claimFeedback: string | null;
  recentNotifications: PlayerAchievementItem[];
  leaderboardData: LeaderboardResponse | null;
  leaderboardLoading: boolean;
  leaderboardError: string | null;
  selectedLeaderboardCategory: LeaderboardCategoryId;
  leaderboardPage: number;
}

const initialState: AchievementsState = {
  achievementsData: null,
  achievementsLoading: false,
  achievementsError: null,
  isLocalPreview: false,
  selectedCategory: 'all',
  selectedStatusFilter: 'all',
  claimLoading: false,
  claimFeedback: null,
  recentNotifications: [],
  leaderboardData: null,
  leaderboardLoading: false,
  leaderboardError: null,
  selectedLeaderboardCategory: 'total_xp',
  leaderboardPage: 1,
};

export const loadPlayerAchievements = createAsyncThunk<
  { data: PlayerAchievementsResponse; isLocalPreview: boolean },
  { category?: AchievementCategory; fallbackProgression: PlayerProgressionSnapshot; isAuthenticated: boolean },
  { rejectValue: string }
>(
  'achievements/loadPlayerAchievements',
  async ({ category, fallbackProgression, isAuthenticated }, { rejectWithValue }) => {
    if (!isAuthenticated) {
      const local = evaluateLocalAchievementsPreview(fallbackProgression);
      return {
        data: category
          ? {
              ...local,
              achievements: local.achievements.filter((item) => item.category === category),
            }
          : local,
        isLocalPreview: true,
      };
    }

    try {
      const data = await fetchPlayerAchievementsFromBackend(category);
      return { data, isLocalPreview: false };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to load achievement records.',
      );
    }
  },
);

export const claimUnlockedAchievementRewards = createAsyncThunk<
  AchievementClaimResponse,
  string | undefined,
  { rejectValue: string }
>('achievements/claimRewards', async (achievementId, { dispatch, rejectWithValue }) => {
  try {
    const res = await claimAchievementRewardsOnBackend(achievementId);
    if (res.xpGranted > 0) {
      dispatch(applyBackendXpSnapshot({ totalXp: res.newTotalXp }));
    }
    return res;
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : 'Unable to claim achievement rewards.',
    );
  }
});

export const loadGlobalLeaderboard = createAsyncThunk<
  LeaderboardResponse,
  { category: LeaderboardCategoryId; page: number; pageSize?: number },
  { rejectValue: string }
>('achievements/loadGlobalLeaderboard', async ({ category, page, pageSize = 10 }, { rejectWithValue }) => {
  try {
    return await fetchGlobalLeaderboardFromBackend({ category, page, pageSize });
  } catch (error) {
    return rejectWithValue(
      error instanceof Error ? error.message : 'Unable to load global leaderboard rankings.',
    );
  }
});

export const achievementsSlice = createSlice({
  name: 'achievements',
  initialState,
  reducers: {
    setSelectedCategory(state, action: PayloadAction<AchievementCategory | 'all'>) {
      state.selectedCategory = action.payload;
    },
    setSelectedStatusFilter(state, action: PayloadAction<'all' | 'unlocked' | 'locked'>) {
      state.selectedStatusFilter = action.payload;
    },
    setSelectedLeaderboardCategory(state, action: PayloadAction<LeaderboardCategoryId>) {
      state.selectedLeaderboardCategory = action.payload;
      state.leaderboardPage = 1;
    },
    setLeaderboardPage(state, action: PayloadAction<number>) {
      state.leaderboardPage = Math.max(1, action.payload);
    },
    pushAchievementNotifications(state, action: PayloadAction<PlayerAchievementItem[]>) {
      for (const item of action.payload) {
        if (!state.recentNotifications.some((existing) => existing.id === item.id)) {
          state.recentNotifications.unshift(item);
        }
      }
      state.recentNotifications = state.recentNotifications.slice(0, 5);
    },
    dismissAchievementNotifications(state) {
      state.recentNotifications = [];
      state.claimFeedback = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadPlayerAchievements.pending, (state) => {
        state.achievementsLoading = true;
        state.achievementsError = null;
      })
      .addCase(loadPlayerAchievements.fulfilled, (state, action) => {
        state.achievementsLoading = false;
        state.achievementsData = action.payload.data;
        state.isLocalPreview = action.payload.isLocalPreview;
        if (!action.payload.isLocalPreview && action.payload.data.recentUnlocked.length > 0) {
          for (const item of action.payload.data.recentUnlocked) {
            if (!state.recentNotifications.some((n) => n.id === item.id)) {
              state.recentNotifications.push(item);
            }
          }
          state.recentNotifications = state.recentNotifications.slice(0, 5);
        }
      })
      .addCase(loadPlayerAchievements.rejected, (state, action) => {
        state.achievementsLoading = false;
        state.achievementsError = action.payload ?? 'Unable to load achievements.';
      })
      .addCase(claimUnlockedAchievementRewards.pending, (state) => {
        state.claimLoading = true;
        state.claimFeedback = null;
      })
      .addCase(claimUnlockedAchievementRewards.fulfilled, (state, action) => {
        state.claimLoading = false;
        state.achievementsData = action.payload.achievements;
        state.claimFeedback =
          action.payload.xpGranted > 0
            ? `Claimed +${action.payload.xpGranted} Achievement XP.`
            : 'All unlocked achievement rewards have already been claimed.';
      })
      .addCase(claimUnlockedAchievementRewards.rejected, (state, action) => {
        state.claimLoading = false;
        state.claimFeedback = action.payload ?? 'Reward claim failed.';
      })
      .addCase(loadGlobalLeaderboard.pending, (state) => {
        state.leaderboardLoading = true;
        state.leaderboardError = null;
      })
      .addCase(loadGlobalLeaderboard.fulfilled, (state, action) => {
        state.leaderboardLoading = false;
        state.leaderboardData = action.payload;
        state.leaderboardPage = action.payload.page;
      })
      .addCase(loadGlobalLeaderboard.rejected, (state, action) => {
        state.leaderboardLoading = false;
        state.leaderboardError = action.payload ?? 'Unable to fetch global rankings.';
      });
  },
});

export const {
  setSelectedCategory,
  setSelectedStatusFilter,
  setSelectedLeaderboardCategory,
  setLeaderboardPage,
  pushAchievementNotifications,
  dismissAchievementNotifications,
} = achievementsSlice.actions;

export default achievementsSlice.reducer;
