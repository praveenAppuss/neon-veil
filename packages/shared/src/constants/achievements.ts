export const ACHIEVEMENT_CATEGORIES = [
  'combat',
  'mission',
  'boss',
  'exploration',
  'weapon',
  'progression',
  'multiplayer',
] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export const ACHIEVEMENT_RARITIES = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
] as const;
export type AchievementRarity = (typeof ACHIEVEMENT_RARITIES)[number];

export const ACHIEVEMENT_RARITY_META: Record<
  AchievementRarity,
  { label: string; borderClass: string; badgeClass: string; accentHex: string }
> = {
  common: {
    label: 'Common',
    borderClass: 'border-slate-400/35',
    badgeClass: 'border-slate-400/50 bg-slate-700/40 text-slate-200',
    accentHex: '#94a3b8',
  },
  uncommon: {
    label: 'Uncommon',
    borderClass: 'border-emerald-400/45',
    badgeClass: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200',
    accentHex: '#34d399',
  },
  rare: {
    label: 'Rare',
    borderClass: 'border-cyan-400/55',
    badgeClass: 'border-cyan-400/65 bg-cyan-500/20 text-cyan-200',
    accentHex: '#22d3ee',
  },
  epic: {
    label: 'Epic',
    borderClass: 'border-purple-400/60',
    badgeClass: 'border-purple-400/70 bg-purple-500/20 text-purple-200',
    accentHex: '#c084fc',
  },
  legendary: {
    label: 'Legendary',
    borderClass: 'border-amber-400/65',
    badgeClass: 'border-amber-400/75 bg-amber-500/20 text-amber-200',
    accentHex: '#fbbf24',
  },
};

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  combat: 'Combat',
  mission: 'Missions',
  boss: 'Boss Battles',
  exploration: 'Exploration',
  weapon: 'Arsenal',
  progression: 'Progression',
  multiplayer: 'Multiplayer',
};

export interface AchievementDefinitionSpec {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  targetValue: number;
  xpReward: number;
  conditionLabel: string;
}

export const ACHIEVEMENT_CATALOG: readonly AchievementDefinitionSpec[] = [
  {
    id: 'first_blood',
    title: 'First Blood',
    description: 'Neutralize your first hostile sentinel in Aethelgard-9.',
    category: 'combat',
    rarity: 'common',
    targetValue: 1,
    xpReward: 50,
    conditionLabel: 'Eliminate 1 enemy',
  },
  {
    id: 'unstoppable_hunter',
    title: 'Unstoppable',
    description: 'Eliminate 100 hostile threats across city operations.',
    category: 'combat',
    rarity: 'rare',
    targetValue: 100,
    xpReward: 250,
    conditionLabel: 'Eliminate 100 enemies',
  },
  {
    id: 'mission_accepted',
    title: 'Mission Accepted',
    description: 'Complete your first operation and extract safely.',
    category: 'mission',
    rarity: 'common',
    targetValue: 1,
    xpReward: 75,
    conditionLabel: 'Complete 1 mission',
  },
  {
    id: 'veteran_operative',
    title: 'Veteran',
    description: 'Complete 25 operations for the Signal Resistance.',
    category: 'mission',
    rarity: 'epic',
    targetValue: 25,
    xpReward: 400,
    conditionLabel: 'Complete 25 missions',
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    description: 'Defeat an apex cybernetic commander in a boss raid.',
    category: 'boss',
    rarity: 'rare',
    targetValue: 1,
    xpReward: 250,
    conditionLabel: 'Defeat 1 boss',
  },
  {
    id: 'apex_protocol',
    title: 'Apex Protocol',
    description: 'Neutralize both THE WARDEN and PHANTOM ZERO.',
    category: 'boss',
    rarity: 'legendary',
    targetValue: 2,
    xpReward: 600,
    conditionLabel: 'Defeat 2 unique bosses',
  },
  {
    id: 'sector_scout',
    title: 'Sector Recon',
    description: 'Breach security perimeters across 3 distinct city sectors.',
    category: 'exploration',
    rarity: 'uncommon',
    targetValue: 3,
    xpReward: 120,
    conditionLabel: 'Unlock 3 sectors',
  },
  {
    id: 'explorer_aethelgard',
    title: 'Explorer',
    description: 'Discover all 5 sectors across Aethelgard-9.',
    category: 'exploration',
    rarity: 'epic',
    targetValue: 5,
    xpReward: 350,
    conditionLabel: 'Unlock all 5 sectors',
  },
  {
    id: 'arsenal_collector',
    title: 'Arms Collector',
    description: 'Acquire 4 distinct weapons in your arsenal.',
    category: 'weapon',
    rarity: 'uncommon',
    targetValue: 4,
    xpReward: 120,
    conditionLabel: 'Own 4 weapons',
  },
  {
    id: 'weapon_specialist',
    title: 'Weapon Specialist',
    description: 'Install 5 weapon calibration upgrade ranks across your arsenal.',
    category: 'weapon',
    rarity: 'rare',
    targetValue: 5,
    xpReward: 220,
    conditionLabel: 'Install 5 weapon upgrades',
  },
  {
    id: 'signal_ascendant',
    title: 'Signal Ascendant',
    description: 'Reach Agent Level 5 through tactical mastery.',
    category: 'progression',
    rarity: 'uncommon',
    targetValue: 5,
    xpReward: 180,
    conditionLabel: 'Reach Level 5',
  },
  {
    id: 'team_player',
    title: 'Team Player',
    description: 'Complete an online co-op multiplayer match with allies.',
    category: 'multiplayer',
    rarity: 'rare',
    targetValue: 1,
    xpReward: 200,
    conditionLabel: 'Complete 1 multiplayer match',
  },
] as const;

export const ACHIEVEMENT_IDS = ACHIEVEMENT_CATALOG.map((item) => item.id);

export const LEADERBOARD_CATEGORIES = [
  'level',
  'total_xp',
  'missions_completed',
  'bosses_defeated',
  'achievements',
  'competitive_rating',
  'multiplayer_victories',
] as const;
export type LeaderboardCategoryId = (typeof LEADERBOARD_CATEGORIES)[number];

export interface LeaderboardCategoryMeta {
  id: LeaderboardCategoryId;
  label: string;
  metricLabel: string;
  available: boolean;
  unavailableReason?: string;
}

export const LEADERBOARD_CATEGORY_META: Record<LeaderboardCategoryId, LeaderboardCategoryMeta> = {
  level: {
    id: 'level',
    label: 'Highest Level',
    metricLabel: 'Agent Level',
    available: true,
  },
  total_xp: {
    id: 'total_xp',
    label: 'Total XP',
    metricLabel: 'Total XP',
    available: true,
  },
  missions_completed: {
    id: 'missions_completed',
    label: 'Missions Completed',
    metricLabel: 'Missions',
    available: true,
  },
  bosses_defeated: {
    id: 'bosses_defeated',
    label: 'Bosses Defeated',
    metricLabel: 'Bosses',
    available: true,
  },
  achievements: {
    id: 'achievements',
    label: 'Achievement Completion',
    metricLabel: 'Achievements',
    available: true,
  },
  competitive_rating: {
    id: 'competitive_rating',
    label: 'Competitive Ranking',
    metricLabel: 'Rating (MMR)',
    available: true,
  },
  multiplayer_victories: {
    id: 'multiplayer_victories',
    label: 'Multiplayer Victories',
    metricLabel: 'Co-op Wins',
    available: false,
    unavailableReason:
      'Multiplayer match results are unavailable until real-time co-op combat is implemented in a future stage.',
  },
};

export function getAchievementSpec(achievementId: string): AchievementDefinitionSpec | undefined {
  return ACHIEVEMENT_CATALOG.find((item) => item.id === achievementId);
}

export function isValidAchievementCategory(value: unknown): value is AchievementCategory {
  return (
    typeof value === 'string' && (ACHIEVEMENT_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isValidLeaderboardCategory(value: unknown): value is LeaderboardCategoryId {
  return (
    typeof value === 'string' && (LEADERBOARD_CATEGORIES as readonly string[]).includes(value)
  );
}
