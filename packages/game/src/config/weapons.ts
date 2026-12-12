import {
  WEAPON_CATALOG,
  WEAPON_IDS,
  computeEffectiveWeaponStats,
  type WeaponCategory,
  type WeaponId,
  type WeaponRarity,
  type WeaponUpgradeLevels,
} from '@neon-veil/shared';

export interface WeaponConfig {
  id: WeaponId;
  name: string;
  shortName: string;
  category: WeaponCategory;
  rarity: WeaponRarity;
  slotNumber: 1 | 2 | 3;
  damage: number;
  fireCooldownMs: number;
  magSize: number;
  initialReserve: number;
  reloadDurationMs: number;
  accuracy: number;
  recoil: number;
  critMultiplier: number;
  pelletCount: number;
  projectileSpeed: number;
  projectileRadius: number;
  projectileRangePx: number;
  spreadRad: number;
  automatic: boolean;
  projectileColor: number;
  trailColor: number;
  muzzleColor: number;
}

export function accuracyToSpreadRad(accuracy: number, pelletCount = 1): number {
  const clamped = Math.max(0.4, Math.min(0.995, accuracy));
  const baseSpread = (1 - clamped) * 0.45;
  return pelletCount > 1 ? Math.max(0.08, baseSpread * 1.35) : Math.max(0.008, baseSpread);
}

export function buildWeaponConfig(
  weaponId: WeaponId,
  upgrades?: Partial<WeaponUpgradeLevels> | null,
  slotNumber?: 1 | 2 | 3,
): WeaponConfig {
  const item = WEAPON_CATALOG[weaponId];
  const stats = computeEffectiveWeaponStats(weaponId, upgrades);

  return {
    id: item.id,
    name: item.name,
    shortName: item.shortName,
    category: item.category,
    rarity: item.rarity,
    slotNumber: slotNumber ?? item.recommendedSlot,
    damage: stats.damage,
    fireCooldownMs: stats.fireCooldownMs,
    magSize: stats.magSize,
    initialReserve: stats.reserveAmmo,
    reloadDurationMs: stats.reloadDurationMs,
    accuracy: stats.accuracy,
    recoil: stats.recoil,
    critMultiplier: stats.critMultiplier,
    pelletCount: stats.pelletCount,
    projectileSpeed: stats.projectileSpeed,
    projectileRadius: stats.projectileRadius,
    projectileRangePx: stats.rangePx,
    spreadRad: accuracyToSpreadRad(stats.accuracy, stats.pelletCount),
    automatic: item.category === 'assault_rifle' || item.category === 'smg',
    projectileColor: item.colorNumber,
    trailColor: item.trailNumber,
    muzzleColor: item.trailNumber,
  };
}

export const WEAPON_CONFIGS: Record<WeaponId, WeaponConfig> = WEAPON_IDS.reduce(
  (acc, id) => {
    acc[id] = buildWeaponConfig(id);
    return acc;
  },
  {} as Record<WeaponId, WeaponConfig>,
);

export const WEAPON_SLOT_MAP: Record<1 | 2 | 3, WeaponId> = {
  1: 'pistol',
  2: 'assault_rifle',
  3: 'energy_weapon',
};
