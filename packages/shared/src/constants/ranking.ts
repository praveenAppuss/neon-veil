export const RANK_TIER_IDS = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'cyber_diamond',
  'apex_signal',
] as const;

export type RankTierId = (typeof RANK_TIER_IDS)[number];

export interface RankTierSpec {
  id: RankTierId;
  label: string;
  minRating: number;
  badgeClass: string;
}

export const RANK_TIER_META: Record<RankTierId, RankTierSpec> = {
  bronze: {
    id: 'bronze',
    label: 'Bronze',
    minRating: 400,
    badgeClass: 'border-amber-700/60 bg-amber-950/50 text-amber-300',
  },
  silver: {
    id: 'silver',
    label: 'Silver',
    minRating: 950,
    badgeClass: 'border-slate-300/60 bg-slate-800/60 text-slate-200',
  },
  gold: {
    id: 'gold',
    label: 'Gold',
    minRating: 1150,
    badgeClass: 'border-amber-400/70 bg-amber-500/20 text-amber-200',
  },
  platinum: {
    id: 'platinum',
    label: 'Platinum',
    minRating: 1350,
    badgeClass: 'border-cyan-300/70 bg-cyan-500/20 text-cyan-200',
  },
  cyber_diamond: {
    id: 'cyber_diamond',
    label: 'Cyber Diamond',
    minRating: 1600,
    badgeClass: 'border-purple-400/75 bg-purple-500/25 text-purple-200',
  },
  apex_signal: {
    id: 'apex_signal',
    label: 'Apex Signal',
    minRating: 1900,
    badgeClass: 'border-rose-400/75 bg-rose-500/25 text-rose-200',
  },
};

export const RANKING_FORMULA_CONSTANTS = {
  baseRating: 1000,
  ratingFloor: 400,
  kFactor: 32,
  formulaSummary: 'Deterministic Elo (K=32) + server-verified performance & boss contribution bonus',
} as const;

export function getRankTierForRating(rating: number): RankTierId {
  if (rating >= RANK_TIER_META.apex_signal.minRating) return 'apex_signal';
  if (rating >= RANK_TIER_META.cyber_diamond.minRating) return 'cyber_diamond';
  if (rating >= RANK_TIER_META.platinum.minRating) return 'platinum';
  if (rating >= RANK_TIER_META.gold.minRating) return 'gold';
  if (rating >= RANK_TIER_META.silver.minRating) return 'silver';
  return 'bronze';
}
