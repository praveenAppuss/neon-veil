/**
 * Non-intrusive UI audio feedback adapter.
 * Staged for Stage 9 Web Audio / Phaser SFX integration while maintaining
 * a clean, silent fallback when audio assets are disabled or unavailable.
 */
export interface UiAudioCueOptions {
  masterVolume?: number;
  sfxVolume?: number;
}

class AudioFeedbackService {
  private lastCueTimestamp = 0;

  public triggerHover(_options?: UiAudioCueOptions): void {
    this.recordCue();
  }

  public triggerConfirm(_options?: UiAudioCueOptions): void {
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
