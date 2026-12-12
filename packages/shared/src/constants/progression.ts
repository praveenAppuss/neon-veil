export const SKILL_IDS = [
  'health_boost',
  'combat_damage',
  'tactical_speed',
  'advanced_reload',
  'critical_strike',
  'defensive_armor',
] as const;

export type SkillId = (typeof SKILL_IDS)[number];

export type SkillLevelsMap = Record<SkillId, number>;

export interface SkillDefinition {
  id: SkillId;
  name: string;
  branch: 'survival' | 'combat';
  tier: 1 | 2;
  parentId: SkillId | null;
  maxLevel: number;
  description: string;
  effectPerLevelLabel: string;
}

export const SKILL_CATALOG: Record<SkillId, SkillDefinition> = {
  health_boost: {
    id: 'health_boost',
    name: 'Health Boost',
    branch: 'survival',
    tier: 1,
    parentId: null,
    maxLevel: 5,
    description: 'Reinforces sub-dermal bio-plating to sustain heavier cybernetic trauma.',
    effectPerLevelLabel: '+20 Max Integrity / rank',
  },
  defensive_armor: {
    id: 'defensive_armor',
    name: 'Defensive Armor',
    branch: 'survival',
    tier: 2,
    parentId: 'health_boost',
    maxLevel: 5,
    description: 'Hardens kinetic-weave armor layers to mitigate incoming projectile impact.',
    effectPerLevelLabel: '+6% Damage Reduction / rank',
  },
  combat_damage: {
    id: 'combat_damage',
    name: 'Combat Damage',
    branch: 'combat',
    tier: 1,
    parentId: null,
    maxLevel: 5,
    description: 'Overclocks kinetic rails and plasma coils for higher weapon output.',
    effectPerLevelLabel: '+10% Weapon Damage / rank',
  },
  tactical_speed: {
    id: 'tactical_speed',
    name: 'Tactical Speed',
    branch: 'combat',
    tier: 2,
    parentId: 'combat_damage',
    maxLevel: 5,
    description: 'Boosts cyber-servo responsiveness for rapid flanking and evasion.',
    effectPerLevelLabel: '+8% Move Speed / rank',
  },
  advanced_reload: {
    id: 'advanced_reload',
    name: 'Advanced Reload',
    branch: 'combat',
    tier: 2,
    parentId: 'combat_damage',
    maxLevel: 5,
    description: 'Streamlines magnetic feed actuators to cycle magazines faster.',
    effectPerLevelLabel: '-10% Reload Time / rank',
  },
  critical_strike: {
    id: 'critical_strike',
    name: 'Critical Strike',
    branch: 'combat',
    tier: 2,
    parentId: 'combat_damage',
    maxLevel: 5,
    description: 'Calibrates optic targeting subroutines to exploit structural weak points.',
    effectPerLevelLabel: '+6% Crit Chance (1.75x) / rank',
  },
};

export interface LevelProgressInfo {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  xpRemainingToNextLevel: number;
  progressRatio: number;
}

export interface PlayerAttributes {
  maxHealth: number;
  moveSpeedMultiplier: number;
  damageMultiplier: number;
  reloadDurationMultiplier: number;
  critChance: number;
  critMultiplier: number;
  armorReduction: number;
}

/**
 * Progressive XP curve: Level 1->2 = 200 XP, Level 2->3 = 320 XP, etc.
 */
export function calculateXpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 200 + (safeLevel - 1) * 120;
}

/**
 * Computes current player level and intra-level XP progress from total accumulated XP.
 */
export function computeLevelProgress(totalXp: number): LevelProgressInfo {
  const safeTotal = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeTotal;
  let required = calculateXpRequiredForLevel(level);

  while (remaining >= required) {
    remaining -= required;
    level += 1;
    required = calculateXpRequiredForLevel(level);
  }

  return {
    level,
    totalXp: safeTotal,
    currentLevelXp: remaining,
    xpForNextLevel: required,
    xpRemainingToNextLevel: required - remaining,
    progressRatio: required > 0 ? remaining / required : 0,
  };
}

export function createDefaultSkillLevels(): SkillLevelsMap {
  return {
    health_boost: 0,
    combat_damage: 0,
    tactical_speed: 0,
    advanced_reload: 0,
    critical_strike: 0,
    defensive_armor: 0,
  };
}

export function normalizeSkillLevels(raw?: Partial<Record<string, number>> | null): SkillLevelsMap {
  const defaults = createDefaultSkillLevels();
  if (!raw) {
    return defaults;
  }

  for (const id of SKILL_IDS) {
    const val = raw[id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      defaults[id] = Math.max(0, Math.min(SKILL_CATALOG[id].maxLevel, Math.floor(val)));
    }
  }
  return defaults;
}

export function getSkillUpgradeCost(skillId: SkillId, currentLevel: number): number | null {
  const def = SKILL_CATALOG[skillId];
  if (currentLevel >= def.maxLevel) {
    return null;
  }
  // Ranks 1-3 cost 1 upgrade point; Ranks 4-5 cost 2 upgrade points.
  return currentLevel >= 3 ? 2 : 1;
}

export function computeTotalPointsSpent(skillLevels: SkillLevelsMap): number {
  let spent = 0;
  for (const id of SKILL_IDS) {
    const rank = Math.max(0, Math.min(SKILL_CATALOG[id].maxLevel, skillLevels[id] ?? 0));
    for (let r = 0; r < rank; r += 1) {
      spent += getSkillUpgradeCost(id, r) ?? 0;
    }
  }
  return spent;
}

export function computePlayerAttributes(skillLevels: SkillLevelsMap): PlayerAttributes {
  const normalized = normalizeSkillLevels(skillLevels);
  return {
    maxHealth: 100 + normalized.health_boost * 20,
    moveSpeedMultiplier: 1 + normalized.tactical_speed * 0.08,
    damageMultiplier: 1 + normalized.combat_damage * 0.1,
    reloadDurationMultiplier: Math.max(0.45, 1 - normalized.advanced_reload * 0.1),
    critChance: Math.min(0.45, normalized.critical_strike * 0.06),
    critMultiplier: 1.75,
    armorReduction: Math.min(0.4, normalized.defensive_armor * 0.06),
  };
}
