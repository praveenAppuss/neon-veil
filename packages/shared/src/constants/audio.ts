export const AUDIO_CHANNEL_IDS = ['master', 'music', 'sfx', 'ambient'] as const;
export type AudioChannelId = (typeof AUDIO_CHANNEL_IDS)[number];

export const MUSIC_TRACK_IDS = [
  'menu',
  'mission_select',
  'gameplay',
  'combat',
  'boss',
  'victory',
  'failure',
] as const;

export type MusicTrackId = (typeof MUSIC_TRACK_IDS)[number];

export const AUDIO_SFX_IDS = [
  // Player
  'player_step',
  'player_damage',
  'player_heal',
  'player_death',
  'player_level_up',
  // Combat
  'weapon_fire',
  'weapon_reload',
  'weapon_switch',
  'hit_confirm',
  'enemy_destroyed',
  'explosion',
  // Enemies
  'enemy_move',
  'enemy_alert',
  'enemy_attack',
  'enemy_damage',
  // Environment
  'door_open',
  'terminal_activate',
  'collect_item',
  'alarm_warning',
  'ambient_hum',
  // Boss
  'boss_intro',
  'boss_phase',
  'boss_attack',
  'boss_shield',
  'boss_defeat',
  // UI
  'ui_hover',
  'ui_confirm',
] as const;

export type AudioSfxId = (typeof AUDIO_SFX_IDS)[number];

export const AUDIO_ATTRIBUTION = {
  musicLicense: 'Original Procedural Web Audio Compositions by Praveen MP (Royalty-Free / In-Engine)',
  sfxLicense: 'Original Procedural Web Audio Synthesis (Zero External Copyrighted Assets)',
} as const;

export interface AudioChannelSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  muted: boolean;
  audioEnabled: boolean;
}

export const DEFAULT_AUDIO_CHANNEL_SETTINGS: AudioChannelSettings = {
  masterVolume: 80,
  musicVolume: 70,
  sfxVolume: 85,
  ambientVolume: 65,
  muted: false,
  audioEnabled: true,
};

export function clampAudioPercent(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeEffectiveChannelGain(
  settings: Partial<AudioChannelSettings>,
  channel: Exclude<AudioChannelId, 'master'>,
): number {
  const audioEnabled = settings.audioEnabled ?? true;
  const muted = settings.muted ?? false;
  if (!audioEnabled || muted) {
    return 0;
  }

  const master = clampAudioPercent(settings.masterVolume, 80) / 100;
  const channelPercent =
    channel === 'music'
      ? clampAudioPercent(settings.musicVolume, 70)
      : channel === 'sfx'
        ? clampAudioPercent(settings.sfxVolume, 85)
        : clampAudioPercent(settings.ambientVolume, 65);

  return Number((master * (channelPercent / 100)).toFixed(4));
}
