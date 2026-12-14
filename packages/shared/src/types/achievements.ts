import type {
  AchievementCategory,
  AchievementRarity,
  LeaderboardCategoryId,
} from '../constants/achievements';
import type { RankTierId } from '../constants/ranking';
import type { CompetitiveSeasonInfo } from './ranking';
import { ACHIEVEMENT_CATALOG } from '../constants/achievements';
import type { PlayerProgressionSnapshot } from './game';

export interface PlayerAchievementItem {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  conditionLabel: string;
  progressValue: number;
  targetValue: number;
  progressRatio: number;
  unlocked: boolean;
  unlockedAt: string | null;
  xpReward: number;
  xpRewarded: number;
  rewardGranted?: boolean;
}

export interface AchievementClaimResponse {
  claimedAchievementIds: string[];
  xpGranted: number;
  newTotalXp: number;
  newLevel: number;
  achievements: PlayerAchievementsResponse;
}

export interface PlayerAchievementsResponse {
  totalCount: number;
  unlockedCount: number;
  completionPercent: number;
  totalAchievementXpEarned: number;
  achievements: PlayerAchievementItem[];
  recentUnlocked: PlayerAchievementItem[];
}

export interface LeaderboardEntryItem {
  rank: number;
  username: string;
  avatarLabel: string;
  level: number;
  totalXp: number;
  missionsCompleted: number;
  bossesDefeated: number;
  achievementsUnlocked: number;
  multiplayerVictories: number;
  metricValue: number;
  isCurrentUser: boolean;
  competitiveRating?: number;
  rankTier?: RankTierId;
  wins?: number;
  losses?: number;
}

export interface LeaderboardResponse {
  category: LeaderboardCategoryId;
  categoryLabel: string;
  metricLabel: string;
  available: boolean;
  unavailableReason: string | null;
  page: number;
  pageSize: number;
  totalPlayers: number;
  totalPages: number;
  entries: LeaderboardEntryItem[];
  currentPlayer: LeaderboardEntryItem | null;
  season?: CompetitiveSeasonInfo | null;
  activeTierFilter?: RankTierId | null;
  awaitingMatchIntegration?: boolean;
}

/**
 * Evaluates local read-only achievement progress preview from a progression snapshot
 * for offline viewing when no authenticated backend record is active.
 */
export function evaluateLocalAchievementsPreview(
  progression: PlayerProgressionSnapshot,
): PlayerAchievementsResponse {
  const totalWeaponRanks = Object.values(progression.weaponUpgrades ?? {}).reduce(
    (sum, stats) =>
      sum + Object.values(stats ?? {}).reduce((inner, rank) => inner + (rank || 0), 0),
    0,
  );
  const progressLookup: Record<string, number> = {
    first_blood: progression.totalEliminations,
    unstoppable_hunter: progression.totalEliminations,
    mission_accepted: progression.missionsCompletedCount,
    veteran_operative: progression.missionsCompletedCount,
    boss_slayer: progression.defeatedBossIds?.length ?? 0,
    apex_protocol: progression.defeatedBossIds?.length ?? 0,
    sector_scout: progression.unlockedEnvironmentIds?.length ?? 1,
    explorer_aethelgard: progression.unlockedEnvironmentIds?.length ?? 1,
    arsenal_collector: progression.ownedWeaponIds.length,
    weapon_specialist: totalWeaponRanks,
    signal_ascendant: progression.level,
    team_player: 0,
  };

  const items: PlayerAchievementItem[] = ACHIEVEMENT_CATALOG.map((spec) => {
    const raw = Math.max(0, progressLookup[spec.id] ?? 0);
    const clamped = Math.min(spec.targetValue, raw);
    const unlocked = raw >= spec.targetValue;
    return {
      id: spec.id,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      rarity: spec.rarity,
      conditionLabel: spec.conditionLabel,
      progressValue: clamped,
      targetValue: spec.targetValue,
      progressRatio: spec.targetValue > 0 ? clamped / spec.targetValue : 0,
      unlocked,
      unlockedAt: null,
      xpReward: spec.xpReward,
      xpRewarded: unlocked ? spec.xpReward : 0,
    };
  });

  const unlockedCount = items.filter((item) => item.unlocked).length;
  return {
    totalCount: items.length,
    unlockedCount,
    completionPercent: items.length > 0 ? Math.round((unlockedCount / items.length) * 100) : 0,
    totalAchievementXpEarned: items.reduce((sum, item) => sum + item.xpRewarded, 0),
    achievements: items,
    recentUnlocked: [],
  };
}
