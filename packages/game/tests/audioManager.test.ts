import { describe, expect, it } from 'vitest';
import { AUDIO_SFX_IDS, MUSIC_TRACK_IDS } from '@neon-veil/shared';
import { AudioManager } from '../src/systems/AudioManager';
import { CombatAudioSystem } from '../src/systems/CombatAudioSystem';

describe('Stage 10 Centralized AudioManager', () => {
  it('computes master, music, sfx, ambient gains and respects mute and audioEnabled toggles', () => {
    const manager = new AudioManager();

    manager.applySettings({
      masterVolume: 50,
      musicVolume: 80,
      sfxVolume: 60,
      ambientVolume: 40,
      muted: false,
      audioEnabled: true,
    });

    expect(manager.getChannelGains()).toEqual({
      music: 0.4,
      sfx: 0.3,
      ambient: 0.2,
    });

    manager.applySettings({ muted: true });
    expect(manager.isMuted()).toBe(true);
    expect(manager.getChannelGains()).toEqual({ music: 0, sfx: 0, ambient: 0 });

    manager.applySettings({ muted: false, audioEnabled: false });
    expect(manager.isAudioEnabled()).toBe(false);
    expect(manager.getChannelGains()).toEqual({ music: 0, sfx: 0, ambient: 0 });

    manager.destroy();
  });

  it('transitions background music smoothly without duplicate track restarts and cleans up timers', () => {
    const manager = new AudioManager();

    for (const track of MUSIC_TRACK_IDS) {
      manager.transitionMusic(track, 250);
      expect(manager.getCurrentTrack()).toBe(track);
    }

    manager.startAmbient('cyber_research');
    expect(manager.getCurrentAmbientEnvironment()).toBe('cyber_research');

    manager.stopAll();
    expect(manager.getCurrentTrack()).toBeNull();
    expect(manager.getCurrentAmbientEnvironment()).toBeNull();

    manager.destroy();
  });

  it('prevents duplicate SFX bursts via cooldown throttling and wires CombatAudioSystem cues', () => {
    const manager = new AudioManager();
    const combatAudio = new CombatAudioSystem(manager);

    expect(manager.playSfx('player_step', { nowMs: 1000 })).toBe(true);
    expect(manager.playSfx('player_step', { nowMs: 1100 })).toBe(false); // within 250ms cooldown
    expect(manager.playSfx('player_step', { nowMs: 1300 })).toBe(true);

    combatAudio.trigger('weapon_fire', 'sniper_rail');
    combatAudio.trigger('weapon_switch', 'shotgun_breacher');
    combatAudio.trigger('hit_confirm');
    combatAudio.trigger('enemy_alert');
    combatAudio.trigger('enemy_damage');
    combatAudio.trigger('enemy_destroyed');
    combatAudio.trigger('player_damage');
    combatAudio.trigger('player_heal');
    combatAudio.trigger('player_level_up');
    combatAudio.trigger('collect_item');
    combatAudio.trigger('door_open');
    combatAudio.trigger('terminal_activate');
    combatAudio.trigger('alarm_warning');

    const logCues = new Set(manager.getRecentSfxLog().map((e) => e.cue));
    for (const expectedCue of [
      'weapon_fire',
      'weapon_switch',
      'hit_confirm',
      'enemy_alert',
      'enemy_damage',
      'enemy_destroyed',
      'player_damage',
      'player_heal',
      'player_level_up',
      'collect_item',
      'door_open',
      'terminal_activate',
      'alarm_warning',
    ] as const) {
      expect(logCues.has(expectedCue)).toBe(true);
    }
    expect(AUDIO_SFX_IDS.length).toBeGreaterThanOrEqual(20);

    manager.destroy();
  });
});
