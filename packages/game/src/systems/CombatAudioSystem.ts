import type { WeaponId } from '@neon-veil/shared';

export type CombatAudioCue =
  | 'weapon_fire'
  | 'weapon_reload'
  | 'enemy_attack'
  | 'enemy_damage'
  | 'enemy_destroyed'
  | 'player_damage';

export interface CombatAudioEvent {
  cue: CombatAudioCue;
  weaponId?: WeaponId;
  timestampMs: number;
}

/**
 * Combat sound-effect dispatch layer prepared for Stage 9 Web Audio / Phaser SFX assets.
 * Operates silently and safely when audio assets are absent.
 */
export class CombatAudioSystem {
  private masterVolume = 0.8;
  private sfxVolume = 0.85;
  private readonly recentEvents: CombatAudioEvent[] = [];

  public setVolumes(masterPercent: number, sfxPercent: number): void {
    this.masterVolume = Math.max(0, Math.min(1, masterPercent / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPercent / 100));
  }

  public getEffectiveSfxGain(): number {
    return this.masterVolume * this.sfxVolume;
  }

  public trigger(cue: CombatAudioCue, weaponId?: WeaponId): void {
    this.recentEvents.push({
      cue,
      weaponId,
      timestampMs: Date.now(),
    });
    if (this.recentEvents.length > 32) {
      this.recentEvents.shift();
    }
  }

  public getRecentEvents(): readonly CombatAudioEvent[] {
    return this.recentEvents;
  }

  public clear(): void {
    this.recentEvents.length = 0;
  }
}
