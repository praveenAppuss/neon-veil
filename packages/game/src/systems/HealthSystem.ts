import type { PlayerHealthSnapshot } from '@neon-veil/shared';

export interface HealthSystemConfig {
  maxHp: number;
  invulnerabilityDurationMs?: number;
}

/**
 * Reusable health, damage invulnerability, and death-state controller
 * shared by the player and enemy units.
 */
export class HealthSystem {
  private maxHp: number;
  private readonly invulnerabilityDurationMs: number;
  private hp: number;
  private invulnerableUntilMs = -Infinity;

  constructor(config: HealthSystemConfig) {
    this.maxHp = Math.max(1, config.maxHp);
    this.invulnerabilityDurationMs = Math.max(0, config.invulnerabilityDurationMs ?? 0);
    this.hp = this.maxHp;
  }

  public takeDamage(amount: number, nowMs: number): { applied: boolean; damage: number; died: boolean } {
    if (amount <= 0 || this.isDead() || this.isInvulnerable(nowMs)) {
      return { applied: false, damage: 0, died: false };
    }

    const previousHp = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    if (this.invulnerabilityDurationMs > 0) {
      this.invulnerableUntilMs = nowMs + this.invulnerabilityDurationMs;
    }

    return {
      applied: true,
      damage: previousHp - this.hp,
      died: this.hp === 0,
    };
  }

  public heal(amount: number): void {
    if (amount <= 0 || this.isDead()) {
      return;
    }
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public isDead(): boolean {
    return this.hp <= 0;
  }

  public isInvulnerable(nowMs: number): boolean {
    return nowMs < this.invulnerableUntilMs;
  }

  public getHp(): number {
    return this.hp;
  }

  public getMaxHp(): number {
    return this.maxHp;
  }

  public setMaxHp(nextMaxHp: number, healDifference = true): void {
    const clamped = Math.max(1, Math.round(nextMaxHp));
    const delta = clamped - this.maxHp;
    this.maxHp = clamped;
    if (healDifference && delta > 0 && !this.isDead()) {
      this.hp = Math.min(this.maxHp, this.hp + delta);
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
    }
  }

  public getSnapshot(nowMs: number): PlayerHealthSnapshot {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      isDead: this.isDead(),
      isInvulnerable: this.isInvulnerable(nowMs),
    };
  }

  public reset(): void {
    this.hp = this.maxHp;
    this.invulnerableUntilMs = -Infinity;
  }
}
