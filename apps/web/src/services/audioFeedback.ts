import { audioManager, type GameSettings, type MusicTrackId } from '@neon-veil/shared';

export interface UiAudioCueOptions {
  masterVolume?: number;
  sfxVolume?: number;
}

/**
 * UI & route-level adapter connecting React UI interactions and persisted
 * user settings cleanly to the centralized @neon-veil/game AudioManager.
 */
class AudioFeedbackService {
  private lastCueTimestamp = 0;

  public syncSettings(settings: Partial<GameSettings>): void {
    audioManager.applySettings(settings);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.toggle('nv-reduced-motion', Boolean(settings.reducedMotion));
    }
  }

  public syncRouteMusic(pathname: string): void {
    let trackId: MusicTrackId = 'menu';
    if (
      pathname.startsWith('/world') ||
      pathname.startsWith('/arsenal') ||
      pathname.startsWith('/progression') ||
      pathname.startsWith('/multiplayer') ||
      pathname.startsWith('/achievements') ||
      pathname.startsWith('/leaderboard')
    ) {
      trackId = 'mission_select';
    } else if (pathname.startsWith('/play')) {
      return;
    }
    audioManager.stopAmbient();
    audioManager.transitionMusic(trackId, 380);
  }

  public triggerHover(options?: UiAudioCueOptions): void {
    if (options) {
      audioManager.applySettings(options);
    }
    audioManager.unlock();
    audioManager.playSfx('ui_hover');
    this.recordCue();
  }

  public triggerConfirm(options?: UiAudioCueOptions): void {
    if (options) {
      audioManager.applySettings(options);
    }
    audioManager.unlock();
    audioManager.playSfx('ui_confirm');
    this.recordCue();
  }

  public getLastCueTimestamp(): number {
    return this.lastCueTimestamp;
  }

  private recordCue(): void {
    this.lastCueTimestamp = Date.now();
  }
}

export const audioFeedback = new AudioFeedbackService();
