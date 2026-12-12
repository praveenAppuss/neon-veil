import {
  computePlayerAttributes,
  createDefaultSkillLevels,
  normalizeSkillLevels,
  type PlayerAttributes,
  type SkillLevelsMap,
} from '@neon-veil/shared';

/**
 * Centralized player statistics manager translating skill ranks into
 * concrete gameplay modifiers for health, speed, damage, reload, crit, and armor.
 */
export class PlayerStatsSystem {
  private skillLevels: SkillLevelsMap;
  private attributes: PlayerAttributes;

  constructor(initialSkills?: Partial<Record<string, number>> | null) {
    this.skillLevels = initialSkills ? normalizeSkillLevels(initialSkills) : createDefaultSkillLevels();
    this.attributes = computePlayerAttributes(this.skillLevels);
  }

  public setSkillLevels(nextSkills: Partial<Record<string, number>> | null | undefined): PlayerAttributes {
    this.skillLevels = normalizeSkillLevels(nextSkills);
    this.attributes = computePlayerAttributes(this.skillLevels);
    return this.attributes;
  }

  public getSkillLevels(): SkillLevelsMap {
    return { ...this.skillLevels };
  }

  public getAttributes(): PlayerAttributes {
    return { ...this.attributes };
  }

  public getEffectiveMaxHp(): number {
    return this.attributes.maxHealth;
  }

  public getEffectiveMoveSpeed(baseSpeed: number): number {
    return Math.round(baseSpeed * this.attributes.moveSpeedMultiplier);
  }

  public getEffectiveReloadDuration(baseDurationMs: number): number {
    return Math.max(250, Math.round(baseDurationMs * this.attributes.reloadDurationMultiplier));
  }

  public rollOutgoingPlayerDamage(
    baseDamage: number,
    randomFn: () => number = Math.random,
    weaponCritMultiplier?: number,
  ): { damage: number; isCritical: boolean } {
    if (baseDamage <= 0) {
      return { damage: 0, isCritical: false };
    }
    const scaled = baseDamage * this.attributes.damageMultiplier;
    const isCritical = this.attributes.critChance > 0 && randomFn() < this.attributes.critChance;
    const effectiveCritMultiplier =
      typeof weaponCritMultiplier === 'number'
        ? Math.max(1.35, weaponCritMultiplier + (this.attributes.critMultiplier - 1.75))
        : this.attributes.critMultiplier;
    const final = isCritical ? scaled * effectiveCritMultiplier : scaled;
    return {
      damage: Math.max(1, Math.round(final)),
      isCritical,
    };
  }

  public mitigateIncomingPlayerDamage(rawDamage: number): number {
    if (rawDamage <= 0) {
      return 0;
    }
    return Math.max(1, Math.round(rawDamage * (1 - this.attributes.armorReduction)));
  }
}
