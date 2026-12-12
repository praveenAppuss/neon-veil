import {
  DEFAULT_AUDIO_CHANNEL_SETTINGS,
  computeEffectiveChannelGain,
  type AudioChannelSettings,
  type AudioSfxId,
  type MusicTrackId,
} from '../constants/audio';
import type { EnvironmentId } from '../constants/environments';
import type { WeaponId } from '../constants/weapons';
import type { GameSettings } from '../types/game';

interface MusicPattern {
  tempoMs: number;
  notesHz: number[];
  waveform: OscillatorType;
  bassHz: number[];
  loop: boolean;
}

const MUSIC_PATTERNS: Record<MusicTrackId, MusicPattern> = {
  menu: {
    tempoMs: 420,
    notesHz: [130.81, 155.56, 196.0, 233.08, 196.0, 155.56, 146.83, 196.0],
    waveform: 'triangle',
    bassHz: [65.41, 65.41, 77.78, 58.27],
    loop: true,
  },
  mission_select: {
    tempoMs: 310,
    notesHz: [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 164.81, 220.0],
    waveform: 'sine',
    bassHz: [73.42, 73.42, 87.31, 65.41],
    loop: true,
  },
  gameplay: {
    tempoMs: 280,
    notesHz: [110.0, 130.81, 164.81, 146.83, 110.0, 164.81, 196.0, 146.83],
    waveform: 'triangle',
    bassHz: [55.0, 55.0, 65.41, 49.0],
    loop: true,
  },
  combat: {
    tempoMs: 175,
    notesHz: [130.81, 196.0, 155.56, 233.08, 130.81, 261.63, 196.0, 174.61],
    waveform: 'sawtooth',
    bassHz: [65.41, 65.41, 77.78, 87.31],
    loop: true,
  },
  boss: {
    tempoMs: 145,
    notesHz: [116.54, 155.56, 233.08, 174.61, 116.54, 246.94, 196.0, 155.56],
    waveform: 'sawtooth',
    bassHz: [58.27, 58.27, 69.3, 51.91],
    loop: true,
  },
  victory: {
    tempoMs: 220,
    notesHz: [261.63, 329.63, 392.0, 523.25],
    waveform: 'triangle',
    bassHz: [130.81, 164.81],
    loop: false,
  },
  failure: {
    tempoMs: 320,
    notesHz: [196.0, 174.61, 146.83, 110.0],
    waveform: 'sine',
    bassHz: [65.41, 55.0],
    loop: false,
  },
};

const SFX_COOLDOWNS_MS: Partial<Record<AudioSfxId, number>> = {
  player_step: 250,
  enemy_move: 420,
  weapon_fire: 45,
  hit_confirm: 40,
  enemy_damage: 45,
  ui_hover: 55,
  alarm_warning: 600,
};

export interface SfxEventRecord {
  cue: AudioSfxId;
  weaponId?: WeaponId;
  timestampMs: number;
}

/**
 * Centralized multi-channel game audio manager built on Web Audio API synthesis
 * with procedural buffer caching, cooldown throttling, smooth music crossfading,
 * environment ambient soundscapes, and safe silent headless operation.
 */
export class AudioManager {
  private settings: AudioChannelSettings = { ...DEFAULT_AUDIO_CHANNEL_SETTINGS };
  private context: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;

  private readonly cachedBuffers = new Map<string, AudioBuffer>();
  private readonly lastCueTimes = new Map<AudioSfxId, number>();
  private readonly recentSfxLog: SfxEventRecord[] = [];

  private currentTrackId: MusicTrackId | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStepIndex = 0;

  private currentAmbientEnv: EnvironmentId | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;

  public applySettings(next: Partial<GameSettings> | Partial<AudioChannelSettings>): void {
    this.settings = {
      masterVolume:
        typeof next.masterVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(next.masterVolume)))
          : this.settings.masterVolume,
      musicVolume:
        typeof next.musicVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(next.musicVolume)))
          : this.settings.musicVolume,
      sfxVolume:
        typeof next.sfxVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(next.sfxVolume)))
          : this.settings.sfxVolume,
      ambientVolume:
        typeof next.ambientVolume === 'number'
          ? Math.max(0, Math.min(100, Math.round(next.ambientVolume)))
          : this.settings.ambientVolume,
      muted: typeof next.muted === 'boolean' ? next.muted : this.settings.muted,
      audioEnabled:
        typeof next.audioEnabled === 'boolean' ? next.audioEnabled : this.settings.audioEnabled,
    };
    this.syncGainNodes();
  }

  public getSettings(): AudioChannelSettings {
    return { ...this.settings };
  }

  public getChannelGains(): { music: number; sfx: number; ambient: number } {
    return {
      music: computeEffectiveChannelGain(this.settings, 'music'),
      sfx: computeEffectiveChannelGain(this.settings, 'sfx'),
      ambient: computeEffectiveChannelGain(this.settings, 'ambient'),
    };
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public isAudioEnabled(): boolean {
    return this.settings.audioEnabled;
  }

  public getCurrentTrack(): MusicTrackId | null {
    return this.currentTrackId;
  }

  public getCurrentAmbientEnvironment(): EnvironmentId | null {
    return this.currentAmbientEnv;
  }

  public getCachedAssetKeys(): string[] {
    return [...this.cachedBuffers.keys()];
  }

  public getRecentSfxLog(): readonly SfxEventRecord[] {
    return this.recentSfxLog;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {});
    }
    return true;
  }

  public transitionMusic(trackId: MusicTrackId, fadeMs = 360): void {
    if (this.currentTrackId === trackId) {
      return;
    }
    this.stopMusic();
    this.currentTrackId = trackId;
    this.musicStepIndex = 0;

    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      const now = ctx.currentTime;
      const targetGain = computeEffectiveChannelGain(this.settings, 'music') * 0.24;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(0.0001, now);
      this.musicGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, targetGain),
        now + Math.max(0.05, fadeMs / 1000),
      );
    }

    const pattern = MUSIC_PATTERNS[trackId];
    this.tickMusicNote(trackId);
    this.musicTimer = setInterval(() => {
      if (this.currentTrackId !== trackId) {
        return;
      }
      if (!pattern.loop && this.musicStepIndex >= pattern.notesHz.length) {
        this.stopMusicTimerOnly();
        return;
      }
      this.tickMusicNote(trackId);
    }, pattern.tempoMs);
  }

  public stopMusic(): void {
    this.stopMusicTimerOnly();
    this.currentTrackId = null;
  }

  public startAmbient(environmentId: EnvironmentId): void {
    if (this.currentAmbientEnv === environmentId) {
      return;
    }
    this.stopAmbient();
    this.currentAmbientEnv = environmentId;

    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) {
      return;
    }

    const noiseBuffer = this.getOrCreateNoiseBuffer(ctx, 'ambient_noise_2s', 2.0);
    if (!noiseBuffer) {
      return;
    }

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = environmentId === 'underground_sector' ? 'lowpass' : 'bandpass';
    filter.frequency.value =
      environmentId === 'neon_city'
        ? 950
        : environmentId === 'underground_sector'
          ? 240
          : environmentId === 'industrial_zone'
            ? 380
            : environmentId === 'cyber_research'
              ? 640
              : 1200;
    filter.Q.value = 1.4;

    source.connect(filter);
    filter.connect(this.ambientGain);
    source.start();

    this.ambientSource = source;
    this.ambientFilter = filter;
  }

  public stopAmbient(): void {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // Ignore already-stopped source errors cleanly
      }
      this.ambientSource = null;
    }
    if (this.ambientFilter) {
      try {
        this.ambientFilter.disconnect();
      } catch {
        // Ignore disconnect errors cleanly
      }
      this.ambientFilter = null;
    }
    this.currentAmbientEnv = null;
  }

  public playSfx(cue: AudioSfxId, options?: { weaponId?: WeaponId; nowMs?: number }): boolean {
    const nowMs = options?.nowMs ?? Date.now();
    const minCooldown = SFX_COOLDOWNS_MS[cue] ?? 0;
    const prevMs = this.lastCueTimes.get(cue) ?? -Infinity;
    if (minCooldown > 0 && nowMs - prevMs < minCooldown) {
      return false;
    }
    this.lastCueTimes.set(cue, nowMs);

    this.recentSfxLog.push({
      cue,
      weaponId: options?.weaponId,
      timestampMs: nowMs,
    });
    if (this.recentSfxLog.length > 64) {
      this.recentSfxLog.shift();
    }

    const gain = computeEffectiveChannelGain(this.settings, 'sfx');
    if (gain <= 0) {
      return true;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) {
      return true;
    }

    this.synthesizeSfxVoice(ctx, this.sfxGain, cue, options?.weaponId);
    return true;
  }

  public stopAll(): void {
    this.stopMusic();
    this.stopAmbient();
  }

  public clearLogs(): void {
    this.recentSfxLog.length = 0;
    this.lastCueTimes.clear();
  }

  public destroy(): void {
    this.stopAll();
    this.cachedBuffers.clear();
    this.clearLogs();
    if (this.context && typeof this.context.close === 'function') {
      void this.context.close().catch(() => {});
    }
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
  }

  private stopMusicTimerOnly(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.context) {
      return this.context;
    }
    if (typeof window === 'undefined') {
      return null;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) {
      return null;
    }

    try {
      const ctx = new Ctor();
      this.context = ctx;
      this.masterGain = ctx.createGain();
      this.musicGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.ambientGain = ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      this.getOrCreateNoiseBuffer(ctx, 'sfx_noise_03s', 0.35);
      this.getOrCreateNoiseBuffer(ctx, 'ambient_noise_2s', 2.0);

      this.syncGainNodes();
      return ctx;
    } catch {
      return null;
    }
  }

  private syncGainNodes(): void {
    if (!this.context || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambientGain) {
      return;
    }
    const now = this.context.currentTime;
    const enabled = this.settings.audioEnabled && !this.settings.muted;
    const master = enabled ? this.settings.masterVolume / 100 : 0;
    const music = (this.settings.musicVolume / 100) * 0.24;
    const sfx = (this.settings.sfxVolume / 100) * 0.55;
    const ambient = (this.settings.ambientVolume / 100) * 0.14;

    this.masterGain.gain.setTargetAtTime(master, now, 0.025);
    this.musicGain.gain.setTargetAtTime(music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);
    this.ambientGain.gain.setTargetAtTime(ambient, now, 0.05);
  }

  private getOrCreateNoiseBuffer(
    ctx: AudioContext,
    key: string,
    durationSec: number,
  ): AudioBuffer | null {
    const existing = this.cachedBuffers.get(key);
    if (existing) {
      return existing;
    }
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const length = Math.max(1, Math.floor(sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      this.cachedBuffers.set(key, buffer);
      return buffer;
    } catch {
      return null;
    }
  }

  private tickMusicNote(trackId: MusicTrackId): void {
    const pattern = MUSIC_PATTERNS[trackId];
    const step = this.musicStepIndex;
    this.musicStepIndex += 1;

    if (!this.context || !this.musicGain || !this.settings.audioEnabled || this.settings.muted) {
      return;
    }
    if (this.context.state === 'suspended') {
      return;
    }

    const now = this.context.currentTime;
    const leadHz = pattern.notesHz[step % pattern.notesHz.length];
    const osc = this.context.createOscillator();
    const env = this.context.createGain();
    osc.type = pattern.waveform;
    osc.frequency.setValueAtTime(leadHz, now);

    const noteDur = Math.max(0.12, (pattern.tempoMs / 1000) * 0.85);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.16, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + noteDur);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + noteDur + 0.02);

    if (step % 2 === 0) {
      const bassHz = pattern.bassHz[Math.floor(step / 2) % pattern.bassHz.length];
      const bassOsc = this.context.createOscillator();
      const bassEnv = this.context.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassHz, now);
      bassEnv.gain.setValueAtTime(0.0001, now);
      bassEnv.gain.linearRampToValueAtTime(0.22, now + 0.02);
      bassEnv.gain.exponentialRampToValueAtTime(0.0001, now + noteDur * 1.6);
      bassOsc.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + noteDur * 1.65);
    }
  }

  private synthesizeSfxVoice(
    ctx: AudioContext,
    dest: GainNode,
    cue: AudioSfxId,
    weaponId?: WeaponId,
  ): void {
    if (ctx.state === 'suspended') {
      return;
    }
    const now = ctx.currentTime;

    const triggerTone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'triangle',
      peak = 0.24,
    ) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env);
      env.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    };

    const triggerNoise = (freq: number, dur: number, peak = 0.22) => {
      const buf = this.getOrCreateNoiseBuffer(ctx, 'sfx_noise_03s', 0.35);
      if (!buf) {
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      const env = ctx.createGain();
      env.gain.setValueAtTime(peak, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(env);
      env.connect(dest);
      src.start(now);
      src.stop(now + dur);
    };

    switch (cue) {
      case 'weapon_fire': {
        const heavy =
          weaponId === 'energy_weapon' ||
          weaponId === 'sniper_rail' ||
          weaponId === 'special_nova';
        const scatter = weaponId === 'shotgun_breacher';
        if (heavy) {
          triggerTone(880, 140, 0.16, 'sawtooth', 0.26);
          triggerNoise(1400, 0.14, 0.18);
        } else if (scatter) {
          triggerTone(240, 65, 0.15, 'square', 0.28);
          triggerNoise(620, 0.16, 0.32);
        } else {
          triggerTone(520, 160, 0.08, 'square', 0.2);
          triggerNoise(1800, 0.07, 0.2);
        }
        break;
      }
      case 'weapon_reload':
        triggerTone(280, 520, 0.14, 'triangle', 0.16);
        break;
      case 'weapon_switch':
        triggerTone(440, 680, 0.08, 'sine', 0.14);
        break;
      case 'hit_confirm':
        triggerTone(740, 980, 0.06, 'sine', 0.16);
        break;
      case 'player_step':
        triggerNoise(340, 0.045, 0.08);
        break;
      case 'enemy_move':
        triggerNoise(260, 0.05, 0.05);
        break;
      case 'enemy_alert':
        triggerTone(520, 880, 0.14, 'sawtooth', 0.15);
        break;
      case 'enemy_attack':
        triggerTone(380, 190, 0.11, 'sawtooth', 0.18);
        break;
      case 'enemy_damage':
        triggerTone(260, 140, 0.08, 'triangle', 0.16);
        break;
      case 'enemy_destroyed':
      case 'explosion':
        triggerTone(160, 42, 0.28, 'sawtooth', 0.3);
        triggerNoise(420, 0.26, 0.3);
        break;
      case 'player_damage':
        triggerTone(190, 75, 0.18, 'sawtooth', 0.28);
        break;
      case 'player_heal':
        triggerTone(392, 784, 0.2, 'sine', 0.18);
        break;
      case 'player_death':
        triggerTone(240, 48, 0.45, 'sawtooth', 0.32);
        break;
      case 'player_level_up':
        triggerTone(440, 880, 0.28, 'triangle', 0.24);
        break;
      case 'door_open':
        triggerTone(180, 320, 0.22, 'triangle', 0.18);
        break;
      case 'terminal_activate':
        triggerTone(520, 1040, 0.2, 'sine', 0.2);
        break;
      case 'collect_item':
        triggerTone(620, 930, 0.14, 'sine', 0.18);
        break;
      case 'alarm_warning':
        triggerTone(660, 440, 0.24, 'square', 0.2);
        break;
      case 'boss_intro':
        triggerTone(140, 58, 0.55, 'sawtooth', 0.3);
        triggerNoise(320, 0.4, 0.22);
        break;
      case 'boss_phase':
        triggerTone(220, 660, 0.38, 'sawtooth', 0.26);
        triggerNoise(900, 0.22, 0.2);
        break;
      case 'boss_attack':
        triggerTone(340, 95, 0.22, 'square', 0.24);
        triggerNoise(780, 0.14, 0.22);
        break;
      case 'boss_shield':
        triggerTone(320, 640, 0.28, 'sine', 0.2);
        break;
      case 'boss_defeat':
        triggerTone(280, 42, 0.72, 'sawtooth', 0.34);
        triggerNoise(460, 0.45, 0.34);
        break;
      case 'ui_hover':
        triggerTone(680, 740, 0.035, 'sine', 0.07);
        break;
      case 'ui_confirm':
        triggerTone(520, 840, 0.09, 'triangle', 0.14);
        break;
      case 'ambient_hum':
        triggerTone(90, 85, 0.25, 'sine', 0.06);
        break;
    }
  }
}

export const audioManager = new AudioManager();
