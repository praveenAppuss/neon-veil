import Phaser from 'phaser';
import type { EnemyArchetypeConfig, EnemySpawnSpec } from '../config/enemies';
import { HealthSystem } from '../systems/HealthSystem';
import type { EnemyBehaviorState } from '../world/lineOfSight';

/**
 * Modular enemy unit combining procedural archetype visuals, a world-space
 * health bar, Arcade Physics body, and patrol/combat state tracking.
 */
export class EnemyUnit {
  public readonly id: string;
  public readonly config: EnemyArchetypeConfig;
  public readonly container: Phaser.GameObjects.Container;
  public readonly body: Phaser.Physics.Arcade.Body;
  public readonly health: HealthSystem;
  public readonly waypoints: ReadonlyArray<{ x: number; y: number }>;

  public waypointIndex = 0;
  public behaviorState: EnemyBehaviorState = 'patrol';
  public alerted = false;
  public lastAttackTimeMs = -Infinity;
  public lastLosCheckMs = -Infinity;
  public cachedLos = false;
  public hitStunUntilMs = 0;
  public detectionUntilMs = 0;
  public attackRecoveryUntilMs = 0;
  public idleUntilMs = 0;
  public lastKnownPlayerPos: { x: number; y: number } | null = null;
  public lostSightAtMs = -Infinity;
  public lastStuckCheckMs = 0;
  public lastStuckX = 0;
  public lastStuckY = 0;
  public stuckUntilMs = 0;
  public stuckFlipSign: 1 | -1 = 1;

  private readonly chassisGroup: Phaser.GameObjects.Container;
  private readonly primaryShape: Phaser.GameObjects.Shape;
  private readonly alertBadge: Phaser.GameObjects.Text;
  private readonly hpBarBg: Phaser.GameObjects.Rectangle;
  private readonly hpBarFill: Phaser.GameObjects.Rectangle;
  private flashUntilMs = 0;

  constructor(scene: Phaser.Scene, spec: EnemySpawnSpec, config: EnemyArchetypeConfig) {
    this.id = spec.id;
    this.config = config;
    this.waypoints = spec.waypoints;
    this.health = new HealthSystem({ maxHp: config.maxHp });

    const start = spec.waypoints[0];
    this.lastStuckX = start.x;
    this.lastStuckY = start.y;
    const shadow = scene.add.ellipse(0, config.bodyRadius, config.bodyRadius * 2, 10, 0x020409, 0.7);

    this.chassisGroup = scene.add.container(0, 0);

    if (config.id === 'security_drone') {
      this.primaryShape = scene.add
        .circle(0, 0, config.bodyRadius, config.primaryColor)
        .setStrokeStyle(2, config.accentColor, 0.95);
      const rotorA = scene.add.rectangle(-12, 0, 6, 14, 0x334155).setStrokeStyle(1, config.accentColor, 0.6);
      const rotorB = scene.add.rectangle(12, 0, 6, 14, 0x334155).setStrokeStyle(1, config.accentColor, 0.6);
      const eye = scene.add.circle(4, 0, 4, config.accentColor, 1);
      this.chassisGroup.add([rotorA, rotorB, this.primaryShape, eye]);
    } else if (config.id === 'cyber_soldier') {
      this.primaryShape = scene.add
        .polygon(0, 0, [-12, -10, 12, -8, 14, 8, -12, 10], config.primaryColor)
        .setStrokeStyle(1.8, config.accentColor, 0.95);
      const visor = scene.add.rectangle(6, 0, 6, 8, config.accentColor, 1);
      const rifle = scene.add.rectangle(14, 4, 14, 3.5, 0x94a3b8);
      this.chassisGroup.add([this.primaryShape, visor, rifle]);
    } else if (config.id === 'assassin') {
      this.primaryShape = scene.add
        .polygon(0, 0, [-14, -9, 15, 0, -14, 9, -8, 0], config.primaryColor)
        .setStrokeStyle(2, config.accentColor, 0.95);
      const bladeL = scene.add.rectangle(10, -7, 14, 2.5, config.accentColor, 0.95).setRotation(-0.2);
      const bladeR = scene.add.rectangle(10, 7, 14, 2.5, config.accentColor, 0.95).setRotation(0.2);
      const core = scene.add.circle(2, 0, 3.5, 0xffffff, 0.9);
      this.chassisGroup.add([bladeL, bladeR, this.primaryShape, core]);
    } else if (config.id === 'ranged_hunter') {
      this.primaryShape = scene.add
        .polygon(0, 0, [-12, -10, 10, -6, 10, 6, -12, 10], config.primaryColor)
        .setStrokeStyle(1.8, config.accentColor, 0.95);
      const longBarrel = scene.add.rectangle(16, 0, 20, 3, config.accentColor, 0.95);
      const optic = scene.add.circle(5, 0, 4, 0x6ee7b7, 1);
      this.chassisGroup.add([this.primaryShape, longBarrel, optic]);
    } else if (config.id === 'elite_commander') {
      this.primaryShape = scene.add
        .polygon(0, 0, [-15, -13, 14, -10, 16, 0, 14, 10, -15, 13], config.primaryColor)
        .setStrokeStyle(2.2, config.accentColor, 0.95);
      const pauldronN = scene.add.rectangle(-3, -13, 12, 6, 0x4c1d95).setStrokeStyle(1, 0xfbbf24, 0.85);
      const pauldronS = scene.add.rectangle(-3, 13, 12, 6, 0x4c1d95).setStrokeStyle(1, 0xfbbf24, 0.85);
      const crest = scene.add.circle(4, 0, 5.5, 0xfbbf24, 0.95);
      const triBarrel = scene.add.rectangle(17, 0, 14, 7, 0x94a3b8).setStrokeStyle(1, config.accentColor, 0.95);
      this.chassisGroup.add([pauldronN, pauldronS, this.primaryShape, triBarrel, crest]);
    } else {
      // Heavy Security Unit / Heavy Guard
      this.primaryShape = scene.add
        .rectangle(0, 0, config.bodyRadius * 2, config.bodyRadius * 1.85, config.primaryColor)
        .setStrokeStyle(2.2, config.accentColor, 0.95);
      const core = scene.add.circle(0, 0, 7, config.id === 'heavy_guard' ? 0xf59e0b : 0xf43f5e, 0.9);
      const cannon = scene.add.rectangle(16, 0, 16, 6, 0x64748b).setStrokeStyle(1, config.accentColor, 0.9);
      this.chassisGroup.add([this.primaryShape, core, cannon]);
    }

    const barWidth = config.bodyRadius * 2.2;
    const barY = -config.bodyRadius - 12;
    this.hpBarBg = scene.add.rectangle(0, barY, barWidth, 4, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155, 0.8);
    this.hpBarFill = scene.add.rectangle(-barWidth / 2, barY, barWidth, 3, config.accentColor, 1).setOrigin(0, 0.5);
    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);

    this.alertBadge = scene.add
      .text(0, barY - 12, '!', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#FBBF24',
        stroke: '#05070C',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.container = scene.add.container(start.x, start.y, [
      shadow,
      this.chassisGroup,
      this.hpBarBg,
      this.hpBarFill,
      this.alertBadge,
    ]);
    this.container.setDepth(24);
    this.container.setData('enemyRef', this);

    scene.physics.add.existing(this.container);
    this.body = this.container.body as Phaser.Physics.Arcade.Body;
    const hitSize = config.bodyRadius * 1.9;
    this.body.setSize(hitSize, hitSize);
    this.body.setOffset(-hitSize / 2, -hitSize / 2);
    this.body.setCollideWorldBounds(true);
  }

  public setFacingAngle(angleRad: number): void {
    this.chassisGroup.setRotation(angleRad);
  }

  public applyDamage(amount: number, nowMs: number): { applied: boolean; died: boolean } {
    const result = this.health.takeDamage(amount, nowMs);
    if (!result.applied) {
      return { applied: false, died: false };
    }

    this.alerted = true;
    this.flashUntilMs = nowMs + 110;
    this.hitStunUntilMs = nowMs + 130;
    this.primaryShape.setFillStyle(0xffffff, 0.9);

    const ratio = Math.max(0, this.health.getHp() / this.health.getMaxHp());
    const fullWidth = this.config.bodyRadius * 2.2;
    this.hpBarBg.setVisible(true);
    this.hpBarFill.setVisible(true);
    this.hpBarFill.width = fullWidth * ratio;

    return { applied: true, died: result.died };
  }

  public setAlertBadgeVisible(visible: boolean, text = '!'): void {
    this.alertBadge.setText(text).setVisible(visible);
  }

  public updateVisualState(nowMs: number): void {
    if (nowMs >= this.flashUntilMs) {
      this.primaryShape.setFillStyle(this.config.primaryColor, 1);
    }
  }

  public stop(): void {
    this.body.setVelocity(0, 0);
  }

  public destroy(): void {
    this.container.destroy(true);
  }
}
