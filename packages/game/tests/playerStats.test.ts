import { describe, expect, it } from 'vitest';
import {
  calculateXpRequiredForLevel,
  computeLevelProgress,
  getSkillUpgradeCost,
} from '@neon-veil/shared';
import { PLAYER_MOVE_SPEED } from '../src/systems/movementMath';
import { HealthSystem } from '../src/systems/HealthSystem';
import { MissionManager } from '../src/systems/MissionManager';
import { PlayerStatsSystem } from '../src/systems/PlayerStatsSystem';
import { WeaponSystem } from '../src/systems/WeaponSystem';

describe('Progressive XP Leveling and Level-Up Detection', () => {
  it('calculates progressive XP thresholds and detects level-ups cleanly', () => {
    expect(calculateXpRequiredForLevel(1)).toBe(200);
    expect(calculateXpRequiredForLevel(2)).toBe(320);
    expect(calculateXpRequiredForLevel(3)).toBe(440);

    const p1 = computeLevelProgress(150);
    expect(p1.level).toBe(1);
    expect(p1.currentLevelXp).toBe(150);
    expect(p1.xpForNextLevel).toBe(200);

    const p2 = computeLevelProgress(200);
    expect(p2.level).toBe(2);
    expect(p2.currentLevelXp).toBe(0);
    expect(p2.xpForNextLevel).toBe(320);

    const p3 = computeLevelProgress(550);
    expect(p3.level).toBe(3);
    expect(p3.currentLevelXp).toBe(30);

    // MissionManager detects crossing level threshold (start at 180 XP, gain 25 XP -> 205 XP = Level 2)
    const manager = new MissionManager('mission-01-signal-breach', 180);
    manager.startMission();
    manager.recordEnemyEliminated();

    const levelUp = manager.consumeLevelUpEvent();
    expect(levelUp).toEqual({
      previousLevel: 1,
      newLevel: 2,
      upgradePointsGained: 1,
      totalPlayerXp: 205,
    });
    expect(manager.consumeLevelUpEvent()).toBeNull();
  });
});

describe('PlayerStatsSystem and Gameplay Upgrades', () => {
  it('applies Health Boost, Combat Damage, Tactical Speed, Advanced Reload, Critical Strike, and Defensive Armor', () => {
    const baseStats = new PlayerStatsSystem();
    expect(baseStats.getEffectiveMaxHp()).toBe(100);
    expect(baseStats.getEffectiveMoveSpeed(PLAYER_MOVE_SPEED)).toBe(240);

    // 1. Health Boost (+20 HP per rank)
    const healthStats = new PlayerStatsSystem({ health_boost: 3 });
    expect(healthStats.getEffectiveMaxHp()).toBe(160);
    const healthSys = new HealthSystem({ maxHp: 100 });
    healthSys.setMaxHp(healthStats.getEffectiveMaxHp(), true);
    expect(healthSys.getMaxHp()).toBe(160);
    expect(healthSys.getHp()).toBe(160);

    // 2. Tactical Speed (+8% move speed per rank)
    const speedStats = new PlayerStatsSystem({ tactical_speed: 2 });
    expect(speedStats.getEffectiveMoveSpeed(PLAYER_MOVE_SPEED)).toBe(Math.round(240 * 1.16));

    // 3. Combat Damage (+10% damage per rank)
    const dmgStats = new PlayerStatsSystem({ combat_damage: 4 });
    const nonCrit = dmgStats.rollOutgoingPlayerDamage(50, () => 0.99);
    expect(nonCrit).toEqual({ damage: 70, isCritical: false });

    // 4. Critical Strike (+6% crit chance per rank, 1.75x multiplier)
    const critStats = new PlayerStatsSystem({ critical_strike: 3 }); // 18% crit chance
    const critHit = critStats.rollOutgoingPlayerDamage(40, () => 0.05);
    expect(critHit).toEqual({ damage: 70, isCritical: true });
    const normalHit = critStats.rollOutgoingPlayerDamage(40, () => 0.5);
    expect(normalHit).toEqual({ damage: 40, isCritical: false });

    // 5. Advanced Reload (-10% reload duration per rank)
    const reloadStats = new PlayerStatsSystem({ advanced_reload: 3 }); // 0.7x duration
    const baseWeapon = new WeaponSystem(1);
    const fastWeapon = new WeaponSystem(reloadStats.getAttributes().reloadDurationMultiplier);
    expect(fastWeapon.getEffectiveReloadDurationMs()).toBeLessThan(
      baseWeapon.getEffectiveReloadDurationMs(),
    );
    fastWeapon.tryFire(1000);
    expect(fastWeapon.startReload(1050)).toBe(true);
    // Still reloading at 500ms, completes at 1050 + effectiveDuration
    expect(fastWeapon.update(1550)).toBe(false);
    expect(fastWeapon.update(1050 + fastWeapon.getEffectiveReloadDurationMs())).toBe(true);

    // 6. Defensive Armor (+6% incoming damage reduction per rank)
    const armorStats = new PlayerStatsSystem({ defensive_armor: 5 }); // 30% reduction
    expect(armorStats.mitigateIncomingPlayerDamage(100)).toBe(70);

    // Skill costs scale cleanly and respect max ranks
    expect(getSkillUpgradeCost('health_boost', 0)).toBe(1);
    expect(getSkillUpgradeCost('health_boost', 3)).toBe(2);
    expect(getSkillUpgradeCost('health_boost', 5)).toBeNull();
  });
});
