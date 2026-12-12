import {
  computeLevelProgress,
  type BossId,
  type LevelUpPayload,
  type MissionCompletedPayload,
  type MissionFailedPayload,
  type MissionNotificationPayload,
  type MissionObjectiveSnapshot,
  type MissionRewardSummary,
  type MissionSnapshot,
  type MissionStatus,
  type MissionWaveSnapshot,
  type ObjectiveType,
} from '@neon-veil/shared';
import { getMissionConfig, type MissionConfig } from '../config/missions';

export function computeLevelFromXp(totalXp: number): number {
  return computeLevelProgress(totalXp).level;
}

/**
 * Pure, framework-agnostic mission manager tracking all 5 objective types,
 * enemy waves, notifications, progressive XP rewards, level-up detection,
 * and completion/failure transitions.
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
  private bossBonusXp = 0;
  private bossDefeatedId: BossId | null = null;
  private priorPlayerXp = 0;
  private lastKnownLevel = 1;
  private pendingLevelUp: LevelUpPayload | null = null;
  private latestNotification: MissionNotificationPayload | null = null;
  private notificationSeq = 0;
  private claimSeq = 0;

  constructor(missionId?: string, priorPlayerXp = 0) {
    this.config = getMissionConfig(missionId);
    this.priorPlayerXp = Math.max(0, priorPlayerXp);
    this.lastKnownLevel = computeLevelProgress(this.priorPlayerXp).level;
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

  public consumeLevelUpEvent(): LevelUpPayload | null {
    const event = this.pendingLevelUp;
    this.pendingLevelUp = null;
    return event;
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
    const completed = this.evaluateCompletion();
    this.checkForLevelUp();
    return completed;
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
    const completed = this.evaluateCompletion();
    this.checkForLevelUp();
    return completed;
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
      this.checkForLevelUp();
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
    this.checkForLevelUp();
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
    this.checkForLevelUp();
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
    const combinedBonusXp = this.waveBonusXp + this.bossBonusXp;
    const totalXpEarned = baseMissionXp + eliminationXp + combinedBonusXp;
    return {
      baseMissionXp,
      eliminationXp,
      waveBonusXp: combinedBonusXp,
      totalXpEarned,
      enemiesEliminated: this.enemiesEliminated,
    };
  }

  public buildCompletedPayload(): MissionCompletedPayload {
    const rewards = this.computeRewardSummary();
    const totalPlayerXp = this.priorPlayerXp + rewards.totalXpEarned;
    this.claimSeq += 1;
    return {
      missionId: this.config.id,
      missionTitle: this.config.title,
      nextMissionId: this.config.nextMissionId,
      objectivesCompleted: this.objectives.filter((o) => o.completed).length,
      totalObjectives: this.objectives.length,
      rewards,
      totalPlayerXp,
      levelProgress: computeLevelProgress(totalPlayerXp),
      rewardClaimId: `${this.config.id}-${Date.now()}-${this.claimSeq}`,
      bossDefeatedId: this.bossDefeatedId ?? undefined,
    };
  }

  public getSnapshot(): MissionSnapshot {
    const earned = this.computeRewardSummary().totalXpEarned;
    const totalPlayerXp = this.priorPlayerXp + earned;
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
      totalPlayerXp,
      levelProgress: computeLevelProgress(totalPlayerXp),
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
    this.bossBonusXp = 0;
    this.bossDefeatedId = null;
    this.lastKnownLevel = computeLevelProgress(this.priorPlayerXp).level;
    this.pendingLevelUp = null;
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

  private checkForLevelUp(): void {
    const earned = this.computeRewardSummary().totalXpEarned;
    const totalPlayerXp = this.priorPlayerXp + earned;
    const nextProgress = computeLevelProgress(totalPlayerXp);
    if (nextProgress.level > this.lastKnownLevel) {
      const gained = nextProgress.level - this.lastKnownLevel;
      const previousLevel = this.lastKnownLevel;
      this.lastKnownLevel = nextProgress.level;
      this.pendingLevelUp = {
        previousLevel,
        newLevel: nextProgress.level,
        upgradePointsGained: gained,
        totalPlayerXp,
      };
      this.pushNotification(
        `LEVEL UP // LVL ${nextProgress.level}`,
        `+${gained} Skill Upgrade Point${gained > 1 ? 's' : ''} Earned`,
        'violet',
      );
    }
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

  public recordBossDefeated(bossId: BossId, xpBonus: number): boolean {
    if (this.status !== 'active' || this.bossDefeatedId === bossId) {
      return false;
    }
    this.bossDefeatedId = bossId;
    this.bossBonusXp += Math.max(0, xpBonus);
    this.incrementObjectiveType('defeat_boss', 1);
    const completed = this.evaluateCompletion();
    this.checkForLevelUp();
    return completed;
  }

  private calculatePartialXp(): number {
    return this.enemiesEliminated * this.config.xpPerElimination + this.waveBonusXp + this.bossBonusXp;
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
