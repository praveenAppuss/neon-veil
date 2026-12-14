import type { BossId, WeaponId } from '@neon-veil/shared';
import type { EnemyArchetypeId } from '../config/enemies';

export type CombatTargetKind = 'player' | EnemyArchetypeId | BossId;

const ARMOR_REDUCTION_BY_TARGET: Record<CombatTargetKind, number> = {
  player: 0,
  security_drone: 0,
  cyber_soldier: 0.08,
  assassin: 0.04,
  ranged_hunter: 0.05,
  elite_commander: 0.16,
  heavy_unit: 0.22,
  heavy_guard: 0.25,
  the_warden: 0.26,
  phantom_zero: 0.18,
};

/**
 * Pure damage & knockback calculation supporting armor mitigation and weapon synergy.
 */
export class DamageSystem {
  public calculateDamage(
    rawDamage: number,
    targetKind: CombatTargetKind,
    weaponId?: WeaponId,
  ): number {
    if (rawDamage <= 0) {
      return 0;
    }

    // High-energy, railgun, and singularity weapons pierce armor against heavy units.
    const baseArmor = ARMOR_REDUCTION_BY_TARGET[targetKind];
    const isArmorPiercing =
      weaponId === 'energy_weapon' || weaponId === 'sniper_rail' || weaponId === 'special_nova';
    const effectiveArmor = isArmorPiercing ? baseArmor * 0.25 : baseArmor;
    return Math.max(1, Math.round(rawDamage * (1 - effectiveArmor)));
  }

  public computeKnockback(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    force: number,
  ): { vx: number; vy: number } {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.0001) {
      return { vx: force, vy: 0 };
    }
    return {
      vx: (dx / dist) * force,
      vy: (dy / dist) * force,
    };
  }
}
