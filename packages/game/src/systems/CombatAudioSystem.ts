import type { AudioSfxId, GameSettings, WeaponId } from '@neon-veil/shared';
import { AudioManager, audioManager } from './AudioManager';

export type CombatAudioCue =
  | 'weapon_fire'
  | 'weapon_reload'
  | 'weapon_switch'
  | 'hit_confirm'
  | 'player_step'
  | 'player_damage'
  | 'player_heal'
  | 'player_death'
  | 'player_level_up'
  | 'enemy_move'
  | 'enemy_alert'
  | 'enemy_attack'
  | 'enemy_damage'
  | 'enemy_destroyed'
  | 'explosion'
  | 'door_open'
  | 'terminal_activate'
  | 'collect_item'
  | 'alarm_warning'
  | 'boss_intro'
  | 'boss_phase'
  | 'boss_attack'
  | 'boss_shield'
  | 'boss_defeat';

export interface CombatAudioEvent {
  cue: CombatAudioCue;
  weaponId?: WeaponId;
  timestampMs: number;
}

/**
 * Combat & gameplay sound-effect dispatch layer delegating synthesis
 * and channel mixing to the centralized AudioManager.
 */
export class CombatAudioSystem {
  private masterVolume = 0.8;
  private sfxVolume = 0.85;
  private muted = false;
  private audioEnabled = true;
  private readonly recentEvents: CombatAudioEvent[] = [];
  private readonly manager: AudioManager;

  constructor(manager: AudioManager = audioManager) {
    this.manager = manager;
  }

  public applySettings(settings: Partial<GameSettings>): void {
    this.masterVolume = Math.max(0, Math.min(1, (settings.masterVolume ?? 80) / 100));
    this.sfxVolume = Math.max(0, Math.min(1, (settings.sfxVolume ?? 85) / 100));
    this.muted = settings.muted ?? false;
    this.audioEnabled = settings.audioEnabled ?? true;
    this.manager.applySettings(settings);
  }

  public setVolumes(masterPercent: number, sfxPercent: number): void {
    this.masterVolume = Math.max(0, Math.min(1, masterPercent / 100));
    this.sfxVolume = Math.max(0, Math.min(1, sfxPercent / 100));
    this.manager.applySettings({
      masterVolume: masterPercent,
      sfxVolume: sfxPercent,
    });
  }

  public getEffectiveSfxGain(): number {
    if (this.muted || !this.audioEnabled) {
      return 0;
    }
    return this.masterVolume * this.sfxVolume;
  }

  public trigger(cue: CombatAudioCue, weaponId?: WeaponId): void {
    const dispatched = this.manager.playSfx(cue as AudioSfxId, { weaponId });
    if (!dispatched && (cue === 'player_step' || cue === 'enemy_move')) {
      return;
    }

    this.recentEvents.push({
      cue,
      weaponId,
      timestampMs: Date.now(),
    });
    if (this.recentEvents.length > 48) {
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
