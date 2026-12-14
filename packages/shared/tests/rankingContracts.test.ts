import { describe, expect, it } from 'vitest';
import {
  LEADERBOARD_CATEGORIES,
  LEADERBOARD_CATEGORY_META,
  RANK_TIER_META,
  getRankTierForRating,
} from '../src';

describe('Stage 16 Competitive Ranking & Tier Contracts', () => {
  it('maps competitive MMR thresholds deterministically across all 6 tiers', () => {
    expect(getRankTierForRating(400)).toBe('bronze');
    expect(getRankTierForRating(950)).toBe('silver');
    expect(getRankTierForRating(1150)).toBe('gold');
    expect(getRankTierForRating(1350)).toBe('platinum');
    expect(getRankTierForRating(1600)).toBe('cyber_diamond');
    expect(getRankTierForRating(1950)).toBe('apex_signal');
    expect(RANK_TIER_META.apex_signal.label).toBe('Apex Signal');
    expect(LEADERBOARD_CATEGORIES).toContain('competitive_rating');
    expect(LEADERBOARD_CATEGORY_META.competitive_rating.available).toBe(true);
  });
});
