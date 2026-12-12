import {
  BOSS_CATALOG,
  computeBossPhaseFromRatio,
  type BossId,
  type BossPhaseNumber,
} from '@neon-veil/shared';

export interface BossDamageOutcome {
  applied: boolean;
  finalDamage: number;
  remainingHp: number;
  previousPhase: BossPhaseNumber;
  newPhase: BossPhaseNumber;
  phaseChanged: boolean;
  defeated: boolean;
}

export interface BossShieldState {
  shieldActive: boolean;
  vulnerable: boolean;
}

export function computeBossIncomingDamage(
  rawDamage: number,
  state: BossShieldState,
): number {
  if (rawDamage <= 0) {
    return 0;
  }
  if (state.shieldActive) {
    return Math.max(1, Math.round(rawDamage * 0.35));
  }
  if (state.vulnerable) {
    return Math.max(1, Math.round(rawDamage * 1.3));
  }
  return Math.max(1, Math.round(rawDamage));
}

export function computeRadialPatternAngles(
  centerAngleRad: number,
  projectileCount: number,
  totalArcRad: number,
): number[] {
  const count = Math.max(1, projectileCount);
  if (count === 1) {
    return [centerAngleRad];
  }
  const angles: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const offset = ((i / (count - 1)) - 0.5) * totalArcRad;
    angles.push(centerAngleRad + offset);
  }
  return angles;
}

export type BossAbilityKind =
  | 'energy_barrage'
  | 'ground_shockwave'
  | 'defensive_shield'
  | 'area_bombardment'
  | 'phase_dash';

export function selectBossAbility(
  bossId: BossId,
  phase: BossPhaseNumber,
  cycleStep: number,
  canUseShield: boolean,
): BossAbilityKind {
  if (canUseShield && phase >= 2 && cycleStep % 4 === 2) {
    return 'defensive_shield';
  }

  if (bossId === 'the_warden') {
    if (phase === 3 && cycleStep % 3 === 1) {
      return 'area_bombardment';
    }
    if (cycleStep % 2 === 1) {
      return 'ground_shockwave';
    }
    return 'energy_barrage';
  }

  // PHANTOM ZERO
  if (phase === 3 && cycleStep % 4 === 3) {
    return 'area_bombardment';
  }
  if (cycleStep % 2 === 1) {
    return 'phase_dash';
  }
  return 'energy_barrage';
}

/**
 * Pure boss health and phase progression tracker reusable across engine and unit tests.
 */
export class BossStateTracker {
  public readonly bossId: BossId;
  public readonly maxHp: number;
  private hp: number;
  private phase: BossPhaseNumber = 1;
  private shieldActive = false;
  private vulnerable = false;

  constructor(bossId: BossId) {
    const spec = BOSS_CATALOG[bossId];
    this.bossId = bossId;
    this.maxHp = spec.maxHp;
    this.hp = spec.maxHp;
  }

  public getHp(): number {
    return this.hp;
  }

  public getPhase(): BossPhaseNumber {
    return this.phase;
  }

  public getHpPercent(): number {
    return Math.max(0, Math.round((this.hp / this.maxHp) * 100));
  }

  public isDefeated(): boolean {
    return this.hp <= 0;
  }

  public setShieldState(shieldActive: boolean, vulnerable: boolean): void {
    this.shieldActive = shieldActive;
    this.vulnerable = vulnerable;
  }

  public getShieldState(): BossShieldState {
    return {
      shieldActive: this.shieldActive,
      vulnerable: this.vulnerable,
    };
  }

  public applyDamage(rawDamage: number): BossDamageOutcome {
    if (this.hp <= 0 || rawDamage <= 0) {
      return {
        applied: false,
        finalDamage: 0,
        remainingHp: this.hp,
        previousPhase: this.phase,
        newPhase: this.phase,
        phaseChanged: false,
        defeated: this.hp <= 0,
      };
    }

    const finalDamage = computeBossIncomingDamage(rawDamage, {
      shieldActive: this.shieldActive,
      vulnerable: this.vulnerable,
    });
    const previousPhase = this.phase;
    this.hp = Math.max(0, this.hp - finalDamage);
    const newPhase = computeBossPhaseFromRatio(this.hp / this.maxHp);
    this.phase = newPhase;

    return {
      applied: true,
      finalDamage,
      remainingHp: this.hp,
      previousPhase,
      newPhase,
      phaseChanged: newPhase !== previousPhase,
      defeated: this.hp <= 0,
    };
  }
}
