import { describe, expect, it } from 'vitest';
import {
  WEAPON_CATALOG,
  WEAPON_CATEGORIES,
  WEAPON_IDS,
  WEAPON_RARITIES,
  canPurchaseWeaponUpgrade,
  computeEffectiveWeaponStats,
  evaluateWeaponUnlocks,
  type WeaponId,
} from '@neon-veil/shared';
import { accuracyToSpreadRad } from '../src/config/weapons';
import { DamageSystem } from '../src/systems/DamageSystem';
import { PlayerStatsSystem } from '../src/systems/PlayerStatsSystem';
import { WeaponSystem } from '../src/systems/WeaponSystem';

describe('Stage 8 Weapon Catalogue, Rarity, and Upgrades', () => {
  it('covers all six weapon categories and five rarity tiers with balanced configs', () => {
    const categories = new Set(WEAPON_IDS.map((id) => WEAPON_CATALOG[id].category));
    const rarities = new Set(WEAPON_IDS.map((id) => WEAPON_CATALOG[id].rarity));

    for (const cat of WEAPON_CATEGORIES) {
      expect(categories.has(cat)).toBe(true);
    }
    for (const rarity of WEAPON_RARITIES) {
      expect(rarities.has(rarity)).toBe(true);
    }
    expect(WEAPON_CATALOG.shotgun_breacher.baseStats.pelletCount).toBe(5);
    expect(WEAPON_CATALOG.special_nova.rarity).toBe('legendary');
  });

  it('computes upgraded weapon statistics and tightens spread/recoil accurately', () => {
    const base = computeEffectiveWeaponStats('assault_rifle');
    const upgraded = computeEffectiveWeaponStats('assault_rifle', {
      damage: 3,
      fire_rate: 2,
      magazine: 2,
      reload_speed: 3,
      accuracy: 4,
      recoil_control: 3,
    });

    expect(upgraded.damage).toBeGreaterThan(base.damage);
    expect(upgraded.fireCooldownMs).toBeLessThan(base.fireCooldownMs);
    expect(upgraded.magSize).toBeGreaterThan(base.magSize);
    expect(upgraded.reloadDurationMs).toBeLessThan(base.reloadDurationMs);
    expect(upgraded.accuracy).toBeGreaterThan(base.accuracy);
    expect(upgraded.recoil).toBeLessThan(base.recoil);
    expect(accuracyToSpreadRad(upgraded.accuracy)).toBeLessThan(accuracyToSpreadRad(base.accuracy));
  });

  it('enforces upgrade ownership, credit balance, rank 4+ prerequisites, and max rank', () => {
    const unowned = canPurchaseWeaponUpgrade({
      owned: false,
      stat: 'damage',
      weaponCredits: 500,
      playerLevel: 5,
    });
    expect(unowned.allowed).toBe(false);

    const lockedRank4 = canPurchaseWeaponUpgrade({
      owned: true,
      upgrades: { damage: 3 },
      stat: 'damage',
      weaponCredits: 500,
      playerLevel: 1,
    });
    expect(lockedRank4.allowed).toBe(false);

    const unlockedRank4ByLevel = canPurchaseWeaponUpgrade({
      owned: true,
      upgrades: { damage: 3 },
      stat: 'damage',
      weaponCredits: 500,
      playerLevel: 2,
    });
    expect(unlockedRank4ByLevel.allowed).toBe(true);

    const insufficientCredits = canPurchaseWeaponUpgrade({
      owned: true,
      upgrades: { damage: 1 },
      stat: 'damage',
      weaponCredits: 10,
      playerLevel: 3,
    });
    expect(insufficientCredits.allowed).toBe(false);

    const maxedOut = canPurchaseWeaponUpgrade({
      owned: true,
      upgrades: { damage: 5 },
      stat: 'damage',
      weaponCredits: 999,
      playerLevel: 5,
    });
    expect(maxedOut.allowed).toBe(false);
  });

  it('evaluates mission, level, and XP weapon unlock conditions without duplicates', () => {
    const owned: WeaponId[] = ['pistol', 'assault_rifle', 'energy_weapon'];
    const unlockedAtLevel2 = evaluateWeaponUnlocks({
      ownedWeaponIds: owned,
      totalXp: 210,
      level: 2,
      completedMissionIds: ['mission-01-blackout-relay'],
    });
    expect(unlockedAtLevel2).toContain('smg_vector');
    expect(unlockedAtLevel2).toContain('shotgun_breacher');
    expect(unlockedAtLevel2).not.toContain('special_nova');

    const unlockedEndgame = evaluateWeaponUnlocks({
      ownedWeaponIds: [...owned, ...unlockedAtLevel2],
      totalXp: 600,
      level: 4,
      completedMissionIds: ['mission-01-blackout-relay', 'mission-02-signal-purge'],
    });
    expect(unlockedEndgame).toEqual(['sniper_rail', 'smg_phantom', 'special_nova']);
  });

  it('applies custom loadouts, upgrades, and weapon crit/armor mechanics in combat systems', () => {
    const ws = new WeaponSystem(1, ['smg_vector', 'shotgun_breacher', 'sniper_rail'], {
      sniper_rail: { damage: 2, magazine: 1, reload_speed: 2 },
    });

    expect(ws.getActiveWeaponId()).toBe('smg_vector');
    expect(ws.getSnapshot(1000).rarity).toBe('uncommon');
    expect(ws.switchSlot(3)).toBe(true);
    expect(ws.getActiveWeaponId()).toBe('sniper_rail');
    const railSnap = ws.getSnapshot(1000);
    expect(railSnap.magSize).toBe(computeEffectiveWeaponStats('sniper_rail', { magazine: 1 }).magSize);
    expect(railSnap.rarity).toBe('epic');

    ws.setLoadout(['pistol', 'shotgun_breacher', 'special_nova']);
    expect(ws.getActiveSlotNumber()).toBe(1);
    expect(ws.getActiveWeaponId()).toBe('pistol');
    expect(ws.switchSlot(2)).toBe(true);
    expect(ws.getActiveConfig().pelletCount).toBe(5);

    const stats = new PlayerStatsSystem({ critical_strike: 5 });
    const critRoll = stats.rollOutgoingPlayerDamage(100, () => 0.01, 2.35);
    expect(critRoll.isCritical).toBe(true);
    expect(critRoll.damage).toBe(235);
    const nonCritRoll = stats.rollOutgoingPlayerDamage(100, () => 0.99, 2.35);
    expect(nonCritRoll.isCritical).toBe(false);
    expect(nonCritRoll.damage).toBe(100);

    const dmg = new DamageSystem();
    expect(dmg.calculateDamage(100, 'heavy_unit', 'sniper_rail')).toBeGreaterThan(
      dmg.calculateDamage(100, 'heavy_unit', 'pistol'),
    );
  });
});
