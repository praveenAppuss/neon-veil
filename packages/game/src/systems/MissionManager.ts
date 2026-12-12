import type {
  MissionCompletedPayload,
  MissionFailedPayload,
  MissionNotificationPayload,
  MissionObjectiveSnapshot,
  MissionRewardSummary,
  MissionSnapshot,
  MissionStatus,
  MissionWaveSnapshot,
  ObjectiveType,
} from '@neon-veil/shared';
import { getMissionConfig, type MissionConfig } from '../config/missions';

export function computeLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, totalXp);
  return Math.floor(safeXp / 300) + 1;
}

/**
 * Pure, framework-agnostic mission manager tracking all 5 objective types,
 * enemy waves, notifications, XP rewards, and completion/failure transitions.
 */
export class MissionManager {
  private config: MissionConfig;
  private status: MissionStatus = 'idle';
  private failureReason: string | null = null;
  private objectives: MissionObjectiveSnapshot[] = [];
  private collectedIds = new Set<string>();
  private activatedIds = new Set<string>();
  private reachedZoneIds = new Set<string>();
  private waveState: MissionWaveSnapshot = {
    currentWave: 0,
    totalWaves: 0,
    status: 'idle',
    enemiesRemainingInWave: 0,
    intermissionSecondsRemaining: 0,
  };
  private enemiesEliminated = 0;
  private waveBonusXp = 0;
  private priorPlayerXp = 0;
  private latestNotification: MissionNotificationPayload | null = null;
  private notificationSeq = 0;

  constructor(missionId?: string, priorPlayerXp = 0) {
    this.config = getMissionConfig(missionId);
    this.priorPlayerXp = Math.max(0, priorPlayerXp);
    this.initializeState();
  }

  public startMission(missionId?: string, priorPlayerXp?: number): MissionSnapshot {
    if (missionId) {
      this.config = getMissionConfig(missionId);
    }
    if (typeof priorPlayerXp === 'number') {
      this.priorPlayerXp = Math.max(0, priorPlayerXp);
    }
    this.initializeState();
    this.status = 'active';
    this.pushNotification('MISSION ACTIVE', this.config.title, 'cyan');
    return this.getSnapshot();
  }

  public restartMission(): MissionSnapshot {
    return this.startMission(this.config.id, this.priorPlayerXp);
  }

  public getConfig(): MissionConfig {
    return this.config;
  }

  public getStatus(): MissionStatus {
    return this.status;
  }

  public updateWaveSnapshot(wave: MissionWaveSnapshot): void {
    if (this.status !== 'active') {
      return;
    }
    this.waveState = { ...wave };
  }

  public recordEnemyEliminated(): boolean {
    if (this.status !== 'active') {
      return false;
    }
    this.enemiesEliminated += 1;
    this.incrementObjectiveType('eliminate', 1);
    return this.evaluateCompletion();
  }

  public recordWaveCleared(waveNumber: number, waveXpBonus: number): boolean {
    if (this.status !== 'active') {
      return false;
    }
    this.waveBonusXp += Math.max(0, waveXpBonus);
    this.setObjectiveProgress('survive_waves', waveNumber);
    this.pushNotification(
      `WAVE ${String(waveNumber).padStart(2, '0')} CLEARED`,
      `+${waveXpBonus} XP Wave Bonus`,
      'violet',
    );
    return this.evaluateCompletion();
  }

  public recordWaveStarted(waveNumber: number, label: string): void {
    if (this.status !== 'active') {
      return;
    }
    this.pushNotification(
      `WAVE ${String(waveNumber).padStart(2, '0')} INBOUND`,
      label,
      'cyan',
    );
  }

  public updatePlayerPosition(x: number, y: number): string[] {
    if (this.status !== 'active') {
      return [];
    }
    const newlyReached: string[] = [];
    for (const zone of this.config.reachZones) {
      if (this.reachedZoneIds.has(zone.id)) {
        continue;
      }
      const dist = Math.hypot(x - zone.x, y - zone.y);
      if (dist <= zone.radius) {
        this.reachedZoneIds.add(zone.id);
        newlyReached.push(zone.id);
        this.incrementObjectiveById(zone.objectiveId, 1);
      }
    }
    if (newlyReached.length > 0) {
      this.evaluateCompletion();
    }
    return newlyReached;
  }

  public collectItem(itemId: string): boolean {
    if (this.status !== 'active' || this.collectedIds.has(itemId)) {
      return false;
    }
    const spec = this.config.collectibles.find((item) => item.id === itemId);
    if (!spec) {
      return false;
    }
    this.collectedIds.add(itemId);
    this.incrementObjectiveById(spec.objectiveId, 1);
    this.pushNotification('ITEM RECOVERED', spec.label, 'cyan');
    this.evaluateCompletion();
    return true;
  }

  public activatePoint(pointId: string): boolean {
    if (this.status !== 'active' || this.activatedIds.has(pointId)) {
      return false;
    }
    const spec = this.config.activationPoints.find((point) => point.id === pointId);
    if (!spec) {
      return false;
    }
    this.activatedIds.add(pointId);
    this.incrementObjectiveById(spec.objectiveId, 1);
    this.pushNotification('RELAY ACTIVATED', spec.label, 'emerald');
    this.evaluateCompletion();
    return true;
  }

  public failMission(reason: string): MissionFailedPayload | null {
    if (this.status !== 'active') {
      return null;
    }
    this.status = 'failed';
    this.failureReason = reason;
    this.pushNotification('MISSION FAILED', reason, 'crimson');

    return {
      missionId: this.config.id,
      missionTitle: this.config.title,
      reason,
      objectivesCompleted: this.objectives.filter((o) => o.completed).length,
      totalObjectives: this.objectives.length,
      enemiesEliminated: this.enemiesEliminated,
      xpEarned: this.calculatePartialXp(),
    };
  }

  public computeRewardSummary(): MissionRewardSummary {
    const eliminationXp = this.enemiesEliminated * this.config.xpPerElimination;
    const baseMissionXp = this.status === 'completed' ? this.config.baseMissionXp : 0;
    const totalXpEarned = baseMissionXp + eliminationXp + this.waveBonusXp;
    return {
      baseMissionXp,
      eliminationXp,
      waveBonusXp: this.waveBonusXp,
      totalXpEarned,
      enemiesEliminated: this.enemiesEliminated,
    };
  }

  public buildCompletedPayload(): MissionCompletedPayload {
    const rewards = this.computeRewardSummary();
    return {
      missionId: this.config.id,
      missionTitle: this.config.title,
      nextMissionId: this.config.nextMissionId,
      objectivesCompleted: this.objectives.filter((o) => o.completed).length,
      totalObjectives: this.objectives.length,
      rewards,
      totalPlayerXp: this.priorPlayerXp + rewards.totalXpEarned,
    };
  }

  public getSnapshot(): MissionSnapshot {
    const earned = this.computeRewardSummary().totalXpEarned;
    return {
      missionId: this.config.id,
      missionTitle: this.config.title,
      missionDescription: this.config.description,
      nextMissionId: this.config.nextMissionId,
      status: this.status,
      failureReason: this.failureReason,
      objectives: this.objectives.map((o) => ({ ...o })),
      wave: { ...this.waveState },
      xpEarned: earned,
      totalPlayerXp: this.priorPlayerXp + earned,
      latestNotification: this.latestNotification ? { ...this.latestNotification } : null,
    };
  }

  private initializeState(): void {
    this.status = 'idle';
    this.failureReason = null;
    this.collectedIds.clear();
    this.activatedIds.clear();
    this.reachedZoneIds.clear();
    this.enemiesEliminated = 0;
    this.waveBonusXp = 0;
    this.latestNotification = null;
    this.objectives = this.config.objectives.map((obj) => ({
      id: obj.id,
      type: obj.type,
      label: obj.label,
      current: 0,
      target: obj.target,
      completed: false,
    }));
    this.waveState = {
      currentWave: 0,
      totalWaves: this.config.waves.length,
      status: 'idle',
      enemiesRemainingInWave: 0,
      intermissionSecondsRemaining: 0,
    };
  }

  private incrementObjectiveType(type: ObjectiveType, delta: number): void {
    for (const obj of this.objectives) {
      if (obj.type === type && !obj.completed) {
        this.applyObjectiveValue(obj, obj.current + delta);
      }
    }
  }

  private incrementObjectiveById(objectiveId: string, delta: number): void {
    const obj = this.objectives.find((item) => item.id === objectiveId);
    if (obj && !obj.completed) {
      this.applyObjectiveValue(obj, obj.current + delta);
    }
  }

  private setObjectiveProgress(type: ObjectiveType, value: number): void {
    for (const obj of this.objectives) {
      if (obj.type === type) {
        this.applyObjectiveValue(obj, Math.max(obj.current, value));
      }
    }
  }

  private applyObjectiveValue(obj: MissionObjectiveSnapshot, nextValue: number): void {
    const wasCompleted = obj.completed;
    obj.current = Math.max(0, Math.min(obj.target, nextValue));
    obj.completed = obj.current >= obj.target;
    if (!wasCompleted && obj.completed) {
      this.pushNotification('OBJECTIVE COMPLETE', obj.label, 'emerald');
    }
  }

  private evaluateCompletion(): boolean {
    if (this.status !== 'active') {
      return false;
    }
    if (this.objectives.every((obj) => obj.completed)) {
      this.status = 'completed';
      this.pushNotification('MISSION ACCOMPLISHED', this.config.title, 'emerald');
      return true;
    }
    return false;
  }

  private calculatePartialXp(): number {
    return this.enemiesEliminated * this.config.xpPerElimination + this.waveBonusXp;
  }

  private pushNotification(
    title: string,
    message: string,
    tone: MissionNotificationPayload['tone'],
  ): void {
    this.notificationSeq += 1;
    this.latestNotification = {
      id: `notif-${this.notificationSeq}`,
      title,
      message,
      tone,
    };
  }
}
