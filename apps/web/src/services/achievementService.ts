import {
  API_PATHS_ACHIEVEMENTS,
  API_PATHS_LEADERBOARD,
  type AchievementCategory,
  type AchievementClaimResponse,
  type LeaderboardCategoryId,
  type LeaderboardResponse,
  type PlayerAchievementsResponse,
  type PlayerCompetitiveSummary,
  type RankTierId,
} from '@neon-veil/shared';
import { apiClient } from './apiClient';

export async function fetchPlayerAchievementsFromBackend(
  category?: AchievementCategory,
): Promise<PlayerAchievementsResponse> {
  const response = await apiClient.get<PlayerAchievementsResponse>(API_PATHS_ACHIEVEMENTS.list, {
    params: category ? { category } : undefined,
  });
  return response.data;
}

export async function claimAchievementRewardsOnBackend(
  achievementId?: string,
): Promise<AchievementClaimResponse> {
  const response = await apiClient.post<AchievementClaimResponse>(API_PATHS_ACHIEVEMENTS.claim, {
    achievement_id: achievementId ?? null,
  });
  return response.data;
}

export async function fetchGlobalLeaderboardFromBackend(params: {
  category: LeaderboardCategoryId;
  page: number;
  pageSize?: number;
  tier?: RankTierId | 'all';
}): Promise<LeaderboardResponse> {
  const queryParams: Record<string, string | number> = {
    category: params.category,
    page: params.page,
    page_size: params.pageSize ?? 10,
  };
  if (params.tier && params.tier !== 'all') {
    queryParams.tier = params.tier;
  }
  const response = await apiClient.get<LeaderboardResponse>(API_PATHS_LEADERBOARD.list, {
    params: queryParams,
  });
  return response.data;
}

export async function fetchMyCompetitiveStandingFromBackend(): Promise<PlayerCompetitiveSummary> {
  const response = await apiClient.get<PlayerCompetitiveSummary>(
    API_PATHS_LEADERBOARD.competitiveMe,
  );
  return response.data;
}
