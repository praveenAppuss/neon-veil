export const WEAPON_CATEGORIES = [
  'pistol',
  'smg',
  'shotgun',
  'assault_rifle',
  'sniper_rifle',
  'special',
] as const;

export type WeaponCategory = (typeof WEAPON_CATEGORIES)[number];

export const WEAPON_CATEGORY_LABELS: Record<WeaponCategory, string> = {
  pistol: 'Pistol',
  smg: 'SMG',
  shotgun: 'Shotgun',
  assault_rifle: 'Assault Rifle',
  sniper_rifle: 'Sniper Rifle',
  special: 'Special',
};

export const WEAPON_RARITIES = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
] as const;

export type WeaponRarity = (typeof WEAPON_RARITIES)[number];

export interface WeaponRarityMeta {
  id: WeaponRarity;
  label: string;
  accentHex: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  badgeBgClass: string;
  progressionValue: number;
}

export const WEAPON_RARITY_META: Record<WeaponRarity, WeaponRarityMeta> = {
  common: {
    id: 'common',
    label: 'Common',
    accentHex: '#94a3b8',
    badgeTextClass: 'text-slate-200',
    badgeBorderClass: 'border-slate-400/50',
    badgeBgClass: 'bg-slate-800/70',
    progressionValue: 1,
  },
  uncommon: {
    id: 'uncommon',
    label: 'Uncommon',
    accentHex: '#00f0ff',
    badgeTextClass: 'text-cyan-200',
    badgeBorderClass: 'border-cyan-400/60',
    badgeBgClass: 'bg-cyan-950/60',
    progressionValue: 2,
  },
  rare: {
    id: 'rare',
    label: 'Rare',
    accentHex: '#a855f7',
    badgeTextClass: 'text-violet-200',
    badgeBorderClass: 'border-violet-400/60',
    badgeBgClass: 'bg-violet-950/60',
    progressionValue: 3,
  },
  epic: {
    id: 'epic',
    label: 'Epic',
    accentHex: '#f43f5e',
    badgeTextClass: 'text-rose-200',
    badgeBorderClass: 'border-rose-400/70',
    badgeBgClass: 'bg-rose-950/60',
    progressionValue: 4,
  },
  legendary: {
    id: 'legendary',
    label: 'Legendary',
    accentHex: '#f59e0b',
    badgeTextClass: 'text-amber-200',
    badgeBorderClass: 'border-amber-400/75',
    badgeBgClass: 'bg-amber-950/60',
    progressionValue: 5,
  },
};

export const WEAPON_IDS = [
  'pistol',
  'assault_rifle',
  'energy_weapon',
  'smg_vector',
  'shotgun_breacher',
  'sniper_rail',
  'smg_phantom',
  'special_nova',
] as const;

export type WeaponId = (typeof WEAPON_IDS)[number];

export const STARTER_WEAPON_IDS: readonly WeaponId[] = [
  'pistol',
  'assault_rifle',
  'energy_weapon',
];

export const DEFAULT_EQUIPPED_LOADOUT: readonly [WeaponId, WeaponId, WeaponId] = [
  'pistol',
  'assault_rifle',
  'energy_weapon',
];

export type WeaponUnlockRule =
  | { type: 'starter'; label: string }
  | { type: 'level'; requiredLevel: number; requiredXp?: number; label: string }
  | { type: 'mission'; requiredMissionId: string; requiredLevel?: number; label: string }
  | { type: 'xp'; requiredXp: number; label: string }
  | {
      type: 'mission_and_level';
      requiredMissionId: string;
      requiredLevel: number;
      label: string;
    };

export interface WeaponStats {
  damage: number;
  fireCooldownMs: number;
  magSize: number;
  reserveAmmo: number;
  reloadDurationMs: number;
  accuracy: number;
  rangePx: number;
  recoil: number;
  critMultiplier: number;
  projectileSpeed: number;
  projectileRadius: number;
  pelletCount: number;
}

export interface WeaponCatalogItem {
  id: WeaponId;
  name: string;
  shortName: string;
  category: WeaponCategory;
  rarity: WeaponRarity;
  description: string;
  recommendedSlot: 1 | 2 | 3;
  baseStats: WeaponStats;
  colorHex: string;
  colorNumber: number;
  trailHex: string;
  trailNumber: number;
  unlockCondition: WeaponUnlockRule;
}

export const WEAPON_CATALOG: Record<WeaponId, WeaponCatalogItem> = {
  pistol: {
    id: 'pistol',
    name: 'N-9 Sidearm',
    shortName: 'N-9',
    category: 'pistol',
    rarity: 'common',
    description:
      'Reliable resistance kinetic pistol calibrated for crisp handling and emergency close-quarters defense.',
    recommendedSlot: 1,
    baseStats: {
      damage: 24,
      fireCooldownMs: 260,
      magSize: 12,
      reserveAmmo: 96,
      reloadDurationMs: 1050,
      accuracy: 0.94,
      rangePx: 540,
      recoil: 2.2,
      critMultiplier: 1.65,
      projectileSpeed: 760,
      projectileRadius: 4,
      pelletCount: 1,
    },
    colorHex: '#22d3ee',
    colorNumber: 0x22d3ee,
    trailHex: '#0891b2',
    trailNumber: 0x0891b2,
    unlockCondition: { type: 'starter', label: 'Starter Issue' },
  },
  assault_rifle: {
    id: 'assault_rifle',
    name: 'VX-47 Pulse Carbine',
    shortName: 'VX-47',
    category: 'assault_rifle',
    rarity: 'uncommon',
    description:
      'Modular street-fighter pulse carbine delivering high cyclic fire and balanced mid-range suppression.',
    recommendedSlot: 2,
    baseStats: {
      damage: 16,
      fireCooldownMs: 115,
      magSize: 30,
      reserveAmmo: 180,
      reloadDurationMs: 1450,
      accuracy: 0.87,
      rangePx: 620,
      recoil: 3.4,
      critMultiplier: 1.5,
      projectileSpeed: 840,
      projectileRadius: 3.5,
      pelletCount: 1,
    },
    colorHex: '#38bdf8',
    colorNumber: 0x38bdf8,
    trailHex: '#0284c7',
    trailNumber: 0x0284c7,
    unlockCondition: { type: 'starter', label: 'Starter Issue' },
  },
  energy_weapon: {
    id: 'energy_weapon',
    name: 'Arc-7 Plasma Lance',
    shortName: 'ARC-7',
    category: 'special',
    rarity: 'rare',
    description:
      'Overcharged ionized capacitor rifle firing high-velocity plasma bolts capable of breaching armored drones.',
    recommendedSlot: 3,
    baseStats: {
      damage: 44,
      fireCooldownMs: 490,
      magSize: 8,
      reserveAmmo: 48,
      reloadDurationMs: 1750,
      accuracy: 0.96,
      rangePx: 680,
      recoil: 4.5,
      critMultiplier: 1.9,
      projectileSpeed: 980,
      projectileRadius: 6,
      pelletCount: 1,
    },
    colorHex: '#a855f7',
    colorNumber: 0xa855f7,
    trailHex: '#c084fc',
    trailNumber: 0xc084fc,
    unlockCondition: { type: 'starter', label: 'Starter Issue' },
  },
  smg_vector: {
    id: 'smg_vector',
    name: 'Kestrel-9 Needle SMG',
    shortName: 'KESTREL',
    category: 'smg',
    rarity: 'uncommon',
    description:
      'Ultra-compact submachine gun engineered for tight alley skirmishes and rapid flank maneuvers.',
    recommendedSlot: 1,
    baseStats: {
      damage: 13,
      fireCooldownMs: 85,
      magSize: 36,
      reserveAmmo: 216,
      reloadDurationMs: 1200,
      accuracy: 0.81,
      rangePx: 460,
      recoil: 3.8,
      critMultiplier: 1.55,
      projectileSpeed: 800,
      projectileRadius: 3,
      pelletCount: 1,
    },
    colorHex: '#00f0ff',
    colorNumber: 0x00f0ff,
    trailHex: '#06b6d4',
    trailNumber: 0x06b6d4,
    unlockCondition: {
      type: 'level',
      requiredLevel: 2,
      requiredXp: 200,
      label: 'Reach Level 2 (200 XP)',
    },
  },
  shotgun_breacher: {
    id: 'shotgun_breacher',
    name: 'Valkyrie-12 Arc Scatter',
    shortName: 'VALKYRIE',
    category: 'shotgun',
    rarity: 'rare',
    description:
      'Five-pellet flechette scattergun tuned for devastating close-range bursts against heavy Aegis patrols.',
    recommendedSlot: 2,
    baseStats: {
      damage: 14,
      fireCooldownMs: 620,
      magSize: 8,
      reserveAmmo: 56,
      reloadDurationMs: 1650,
      accuracy: 0.72,
      rangePx: 410,
      recoil: 6.5,
      critMultiplier: 1.6,
      projectileSpeed: 740,
      projectileRadius: 3.5,
      pelletCount: 5,
    },
    colorHex: '#f472b6',
    colorNumber: 0xf472b6,
    trailHex: '#db2777',
    trailNumber: 0xdb2777,
    unlockCondition: {
      type: 'mission',
      requiredMissionId: 'mission-01-blackout-relay',
      requiredLevel: 3,
      label: 'Complete Operation Blackout Relay or Reach Level 3',
    },
  },
  sniper_rail: {
    id: 'sniper_rail',
    name: 'Longbow-X Rail Rifle',
    shortName: 'LONGBOW',
    category: 'sniper_rifle',
    rarity: 'epic',
    description:
      'Electromagnetic precision rail rifle accelerating hyper-dense tungsten slugs across entire city blocks.',
    recommendedSlot: 3,
    baseStats: {
      damage: 78,
      fireCooldownMs: 880,
      magSize: 5,
      reserveAmmo: 35,
      reloadDurationMs: 2100,
      accuracy: 0.99,
      rangePx: 920,
      recoil: 5.8,
      critMultiplier: 2.35,
      projectileSpeed: 1320,
      projectileRadius: 4.5,
      pelletCount: 1,
    },
    colorHex: '#fb7185',
    colorNumber: 0xfb7185,
    trailHex: '#e11d48',
    trailNumber: 0xe11d48,
    unlockCondition: {
      type: 'xp',
      requiredXp: 520,
      label: 'Accumulate 520 Total XP',
    },
  },
  smg_phantom: {
    id: 'smg_phantom',
    name: 'Spectre-V Void Shredder',
    shortName: 'SPECTRE',
    category: 'smg',
    rarity: 'rare',
    description:
      'Stealth-suppressed high-capacity SMG utilizing destabilized phase rounds with minimal muzzle signature.',
    recommendedSlot: 1,
    baseStats: {
      damage: 17,
      fireCooldownMs: 92,
      magSize: 42,
      reserveAmmo: 252,
      reloadDurationMs: 1180,
      accuracy: 0.89,
      rangePx: 500,
      recoil: 2.6,
      critMultiplier: 1.75,
      projectileSpeed: 860,
      projectileRadius: 3.2,
      pelletCount: 1,
    },
    colorHex: '#818cf8',
    colorNumber: 0x818cf8,
    trailHex: '#6366f1',
    trailNumber: 0x6366f1,
    unlockCondition: {
      type: 'mission',
      requiredMissionId: 'mission-02-signal-purge',
      requiredLevel: 4,
      label: 'Complete Signal Purge or Reach Level 4',
    },
  },
  special_nova: {
    id: 'special_nova',
    name: 'Helios-Zero Singularity Cannon',
    shortName: 'HELIOS-0',
    category: 'special',
    rarity: 'legendary',
    description:
      'Experimental black-market singularity launcher firing compressed antimatter cores that shred elite units.',
    recommendedSlot: 3,
    baseStats: {
      damage: 96,
      fireCooldownMs: 740,
      magSize: 6,
      reserveAmmo: 36,
      reloadDurationMs: 1900,
      accuracy: 0.97,
      rangePx: 760,
      recoil: 6.2,
      critMultiplier: 2.25,
      projectileSpeed: 1040,
      projectileRadius: 7,
      pelletCount: 1,
    },
    colorHex: '#fbbf24',
    colorNumber: 0xfbbf24,
    trailHex: '#f59e0b',
    trailNumber: 0xf59e0b,
    unlockCondition: {
      type: 'mission_and_level',
      requiredMissionId: 'mission-02-signal-purge',
      requiredLevel: 4,
      label: 'Complete Signal Purge & Reach Level 4',
    },
  },
};

export const WEAPON_UPGRADE_STAT_IDS = [
  'damage',
  'fire_rate',
  'magazine',
  'reload_speed',
  'accuracy',
  'recoil_control',
] as const;

export type WeaponUpgradeStatId = (typeof WEAPON_UPGRADE_STAT_IDS)[number];

export type WeaponUpgradeLevels = Record<WeaponUpgradeStatId, number>;

export type WeaponUpgradesMap = Partial<Record<WeaponId, Partial<WeaponUpgradeLevels>>>;

export interface WeaponUpgradeDefinition {
  id: WeaponUpgradeStatId;
  name: string;
  description: string;
  effectSummary: string;
  baseCost: number;
  costStep: number;
  maxRank: number;
}

export const MAX_WEAPON_UPGRADE_RANK = 5;

export const WEAPON_UPGRADE_DEFINITIONS: readonly WeaponUpgradeDefinition[] = [
  {
    id: 'damage',
    name: 'Core Overclock',
    description: 'Increases projectile kinetic and thermal output per rank.',
    effectSummary: '+12% Damage / rank',
    baseCost: 35,
    costStep: 25,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
  {
    id: 'fire_rate',
    name: 'Cyclic Actuator',
    description: 'Reduces trigger reset delay between consecutive shots.',
    effectSummary: '-7% Fire Cooldown / rank',
    baseCost: 35,
    costStep: 25,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
  {
    id: 'magazine',
    name: 'Extended Cell',
    description: 'Expands magazine capacity and reserve ammunition cache.',
    effectSummary: '+20% Mag Size / rank',
    baseCost: 30,
    costStep: 20,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
  {
    id: 'reload_speed',
    name: 'Magnetic Ejector',
    description: 'Accelerates tactical magazine swap and capacitor cycling.',
    effectSummary: '-10% Reload Time / rank',
    baseCost: 30,
    costStep: 20,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
  {
    id: 'accuracy',
    name: 'Gyro Targeting',
    description: 'Tightens projectile dispersion during sustained fire.',
    effectSummary: '+1.5% Accuracy / rank',
    baseCost: 30,
    costStep: 20,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
  {
    id: 'recoil_control',
    name: 'Kinetic Dampener',
    description: 'Absorbs muzzle kick and improves follow-up target tracking.',
    effectSummary: '-14% Recoil / rank',
    baseCost: 25,
    costStep: 20,
    maxRank: MAX_WEAPON_UPGRADE_RANK,
  },
];

export const DEFAULT_WEAPON_UPGRADE_LEVELS: WeaponUpgradeLevels = {
  damage: 0,
  fire_rate: 0,
  magazine: 0,
  reload_speed: 0,
  accuracy: 0,
  recoil_control: 0,
};

export interface WeaponUnlockRecord {
  weaponId: WeaponId;
  unlockedAt: string;
  source: string;
}

export function normalizeWeaponUpgradeLevels(
  upgrades?: Partial<WeaponUpgradeLevels> | null,
): WeaponUpgradeLevels {
  const clampRank = (value: unknown): number => {
    const parsed = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 0;
    return Math.max(0, Math.min(MAX_WEAPON_UPGRADE_RANK, parsed));
  };

  return {
    damage: clampRank(upgrades?.damage),
    fire_rate: clampRank(upgrades?.fire_rate),
    magazine: clampRank(upgrades?.magazine),
    reload_speed: clampRank(upgrades?.reload_speed),
    accuracy: clampRank(upgrades?.accuracy),
    recoil_control: clampRank(upgrades?.recoil_control),
  };
}

export function getWeaponUpgradeDefinition(stat: WeaponUpgradeStatId): WeaponUpgradeDefinition {
  const def = WEAPON_UPGRADE_DEFINITIONS.find((item) => item.id === stat);
  if (!def) {
    throw new Error(`Unknown weapon upgrade stat: ${stat}`);
  }
  return def;
}

export function getWeaponUpgradeCost(stat: WeaponUpgradeStatId, currentRank: number): number {
  const def = getWeaponUpgradeDefinition(stat);
  return def.baseCost + Math.max(0, currentRank) * def.costStep;
}

export function getTotalWeaponUpgradeRanks(upgrades?: Partial<WeaponUpgradeLevels> | null): number {
  const normalized = normalizeWeaponUpgradeLevels(upgrades);
  return WEAPON_UPGRADE_STAT_IDS.reduce((sum, stat) => sum + normalized[stat], 0);
}

export function checkWeaponUpgradePrerequisite(
  upgrades: Partial<WeaponUpgradeLevels> | null | undefined,
  stat: WeaponUpgradeStatId,
  playerLevel: number,
): { allowed: boolean; reason?: string } {
  const normalized = normalizeWeaponUpgradeLevels(upgrades);
  const currentRank = normalized[stat];
  if (currentRank >= MAX_WEAPON_UPGRADE_RANK) {
    return { allowed: false, reason: 'Maximum upgrade rank reached.' };
  }
  if (currentRank >= 3) {
    const totalRanks = getTotalWeaponUpgradeRanks(normalized);
    if (playerLevel < 2 && totalRanks < 4) {
      return {
        allowed: false,
        reason: 'Rank 4+ requires Pilot Level 2 or 4 total upgrades on this weapon.',
      };
    }
  }
  return { allowed: true };
}

export function canPurchaseWeaponUpgrade(params: {
  owned: boolean;
  upgrades?: Partial<WeaponUpgradeLevels> | null;
  stat: WeaponUpgradeStatId;
  weaponCredits: number;
  playerLevel: number;
}): { allowed: boolean; cost: number; reason?: string } {
  if (!params.owned) {
    return { allowed: false, cost: 0, reason: 'Weapon must be unlocked before upgrading.' };
  }
  const normalized = normalizeWeaponUpgradeLevels(params.upgrades);
  const prereq = checkWeaponUpgradePrerequisite(normalized, params.stat, params.playerLevel);
  const cost = getWeaponUpgradeCost(params.stat, normalized[params.stat]);
  if (!prereq.allowed) {
    return { allowed: false, cost, reason: prereq.reason };
  }
  if (params.weaponCredits < cost) {
    return {
      allowed: false,
      cost,
      reason: `Requires ${cost} Weapon Credits.`,
    };
  }
  return { allowed: true, cost };
}

export function computeEffectiveWeaponStats(
  weaponId: WeaponId,
  upgrades?: Partial<WeaponUpgradeLevels> | null,
): WeaponStats {
  const base = WEAPON_CATALOG[weaponId].baseStats;
  const ranks = normalizeWeaponUpgradeLevels(upgrades);

  const damage = Math.round(base.damage * (1 + ranks.damage * 0.12));
  const fireCooldownMs = Math.max(
    55,
    Math.round(base.fireCooldownMs * Math.max(0.55, 1 - ranks.fire_rate * 0.07)),
  );
  const magBonus =
    ranks.magazine > 0 ? Math.max(ranks.magazine, Math.round(base.magSize * ranks.magazine * 0.2)) : 0;
  const magSize = base.magSize + magBonus;
  const reserveAmmo = base.reserveAmmo + magBonus * 4;
  const reloadDurationMs = Math.max(
    480,
    Math.round(base.reloadDurationMs * Math.max(0.45, 1 - ranks.reload_speed * 0.1)),
  );
  const accuracy = Number(Math.min(0.995, base.accuracy + ranks.accuracy * 0.015).toFixed(3));
  const recoil = Number(
    Math.max(0.5, base.recoil * Math.max(0.3, 1 - ranks.recoil_control * 0.14)).toFixed(2),
  );

  return {
    ...base,
    damage,
    fireCooldownMs,
    magSize,
    reserveAmmo,
    reloadDurationMs,
    accuracy,
    recoil,
  };
}

export function isWeaponUnlockedByCondition(
  weaponId: WeaponId,
  params: { totalXp: number; level: number; completedMissionIds: readonly string[] },
): boolean {
  const rule = WEAPON_CATALOG[weaponId].unlockCondition;
  const completedSet = new Set(params.completedMissionIds);
  switch (rule.type) {
    case 'starter':
      return true;
    case 'level':
      return (
        params.level >= rule.requiredLevel ||
        (rule.requiredXp !== undefined && params.totalXp >= rule.requiredXp)
      );
    case 'xp':
      return params.totalXp >= rule.requiredXp;
    case 'mission':
      return (
        completedSet.has(rule.requiredMissionId) ||
        (rule.requiredLevel !== undefined && params.level >= rule.requiredLevel)
      );
    case 'mission_and_level':
      return completedSet.has(rule.requiredMissionId) && params.level >= rule.requiredLevel;
    default:
      return false;
  }
}

export function evaluateWeaponUnlocks(params: {
  ownedWeaponIds: readonly WeaponId[];
  totalXp: number;
  level: number;
  completedMissionIds: readonly string[];
}): WeaponId[] {
  const ownedSet = new Set(params.ownedWeaponIds);
  const newlyUnlocked: WeaponId[] = [];
  for (const weaponId of WEAPON_IDS) {
    if (!ownedSet.has(weaponId) && isWeaponUnlockedByCondition(weaponId, params)) {
      newlyUnlocked.push(weaponId);
    }
  }
  return newlyUnlocked;
}
