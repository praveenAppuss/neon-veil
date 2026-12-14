import type { RankTierId } from '../constants/ranking';

export interface CompetitiveSeasonInfo {
  seasonNumber: number;
  code: string;
  title: string;
  isActive: boolean;
  baseRating: number;
  ratingFloor: number;
  startsAt: string;
  endsAt: string | null;
}

export interface RankedMatchHistoryItem {
  sessionId: string;
  missionId: string;
  outcome: 'win' | 'loss';
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  tierAfter: RankTierId;
  damageDealt: number;
  eliminations: number;
  verifiedByServer: boolean;
  createdAt: string;
}

export interface PlayerCompetitiveSummary {
  season: CompetitiveSeasonInfo;
  rating: number;
  peakRating: number;
  tier: RankTierId;
  wins: number;
  losses: number;
  matchesPlayed: number;
  winStreak: number;
  lastRatingDelta: number;
  recentMatches: RankedMatchHistoryItem[];
}

export interface SecurityEventItem {
  id: number;
  userId: number | null;
  profileKey: string;
  eventType: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | string;
  suspicionPoints: number;
  actionTaken: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface RestrictedAccountSummary {
  userId: number;
  username: string;
  role: 'player' | 'admin' | string;
  restrictedUntil: string | null;
  restrictionReason: string | null;
  recentSuspicionScore: number;
}

export interface MatchAuditSummary {
  sessionId: string;
  roomId: string;
  missionId: string;
  environmentId: string;
  status: string;
  verified: boolean;
  totalTeamEliminations: number;
  bossDefeatedId: string | null;
  flagsCount: number;
  createdAt: string;
}

export interface ModerationActionItem {
  id: number;
  adminUserId: number;
  adminUsername: string;
  targetUserId: number;
  actionType: string;
  reason: string;
  durationMinutes: number | null;
  createdAt: string;
}

export interface ModerationActionRequest {
  target_user_id: number;
  duration_minutes?: number;
  reason: string;
}

export interface PlayerSecuritySummary {
  account: RestrictedAccountSummary;
  recentEvents: SecurityEventItem[];
  moderationActions: ModerationActionItem[];
}

export interface AdminSecurityOverviewResponse {
  totalSecurityEvents: number;
  flaggedMatchesCount: number;
  restrictedAccountsCount: number;
  securityEvents: SecurityEventItem[];
  restrictedAccounts: RestrictedAccountSummary[];
  matchAudits: MatchAuditSummary[];
  moderationActions: ModerationActionItem[];
}
