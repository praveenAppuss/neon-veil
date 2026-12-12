import type { MissionWaveSnapshot, WavePhaseStatus } from '@neon-veil/shared';
import type { MissionWaveConfig } from '../config/missions';

export interface WaveManagerCallbacks {
  onSpawnWave: (wave: MissionWaveConfig) => void;
  onWaveStarted?: (waveNumber: number, label: string) => void;
  onWaveCleared?: (waveNumber: number, waveXpBonus: number) => void;
  onAllWavesCompleted?: () => void;
}

/**
 * Pure, configurable enemy wave progression manager supporting
 * progressive difficulty, wave completion detection, and timed intermissions.
 */
export class WaveManager {
  private readonly waves: readonly MissionWaveConfig[];
  private readonly callbacks: WaveManagerCallbacks;

  private status: WavePhaseStatus = 'idle';
  private currentWaveIndex = -1;
  private enemiesRemainingInWave = 0;
  private intermissionRemainingMs = 0;

  constructor(waves: readonly MissionWaveConfig[], callbacks: WaveManagerCallbacks) {
    this.waves = waves;
    this.callbacks = callbacks;
  }

  public start(): void {
    this.currentWaveIndex = -1;
    this.enemiesRemainingInWave = 0;
    this.intermissionRemainingMs = 0;

    if (this.waves.length === 0) {
      this.status = 'completed';
      this.callbacks.onAllWavesCompleted?.();
      return;
    }

    this.launchWave(0);
  }

  public recordEnemyDefeated(): void {
    if (this.status !== 'active') {
      return;
    }

    this.enemiesRemainingInWave = Math.max(0, this.enemiesRemainingInWave - 1);
    if (this.enemiesRemainingInWave > 0) {
      return;
    }

    const clearedWave = this.waves[this.currentWaveIndex];
    this.callbacks.onWaveCleared?.(clearedWave.waveNumber, clearedWave.waveXpBonus);

    const hasNextWave = this.currentWaveIndex + 1 < this.waves.length;
    if (!hasNextWave) {
      this.status = 'completed';
      this.intermissionRemainingMs = 0;
      this.callbacks.onAllWavesCompleted?.();
      return;
    }

    if (clearedWave.intermissionMs > 0) {
      this.status = 'intermission';
      this.intermissionRemainingMs = clearedWave.intermissionMs;
    } else {
      this.launchWave(this.currentWaveIndex + 1);
    }
  }

  public update(deltaMs: number, pausedOrEnded: boolean): void {
    if (pausedOrEnded || this.status !== 'intermission') {
      return;
    }

    this.intermissionRemainingMs = Math.max(0, this.intermissionRemainingMs - deltaMs);
    if (this.intermissionRemainingMs === 0) {
      this.launchWave(this.currentWaveIndex + 1);
    }
  }

  public getSnapshot(): MissionWaveSnapshot {
    const currentWaveNumber =
      this.currentWaveIndex >= 0 && this.currentWaveIndex < this.waves.length
        ? this.waves[this.currentWaveIndex].waveNumber
        : 0;

    return {
      currentWave: currentWaveNumber,
      totalWaves: this.waves.length,
      status: this.status,
      enemiesRemainingInWave: this.enemiesRemainingInWave,
      intermissionSecondsRemaining: Math.ceil(this.intermissionRemainingMs / 1000),
    };
  }

  private launchWave(index: number): void {
    const wave = this.waves[index];
    if (!wave) {
      return;
    }

    this.currentWaveIndex = index;
    this.status = 'active';
    this.enemiesRemainingInWave = wave.enemies.length;
    this.intermissionRemainingMs = 0;

    this.callbacks.onSpawnWave(wave);
    this.callbacks.onWaveStarted?.(wave.waveNumber, wave.label);
  }
}
