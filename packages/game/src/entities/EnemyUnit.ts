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

  private readonly chassisGroup: Phaser.GameObjects.Container;
  private readonly primaryShape: Phaser.GameObjects.Shape;
  private readonly hpBarBg: Phaser.GameObjects.Rectangle;
  private readonly hpBarFill: Phaser.GameObjects.Rectangle;
  private flashUntilMs = 0;

  constructor(scene: Phaser.Scene, spec: EnemySpawnSpec, config: EnemyArchetypeConfig) {
    this.id = spec.id;
    this.config = config;
    this.waypoints = spec.waypoints;
    this.health = new HealthSystem({ maxHp: config.maxHp });

    const start = spec.waypoints[0];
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
    } else {
      // Heavy Security Unit
      this.primaryShape = scene.add
        .rectangle(0, 0, config.bodyRadius * 2, config.bodyRadius * 1.85, config.primaryColor)
        .setStrokeStyle(2.2, config.accentColor, 0.95);
      const core = scene.add.circle(0, 0, 7, 0xf43f5e, 0.9);
      const cannon = scene.add.rectangle(16, 0, 16, 6, 0x64748b).setStrokeStyle(1, config.accentColor, 0.9);
      this.chassisGroup.add([this.primaryShape, core, cannon]);
    }

    const barWidth = config.bodyRadius * 2.2;
    const barY = -config.bodyRadius - 12;
    this.hpBarBg = scene.add.rectangle(0, barY, barWidth, 4, 0x0f172a, 0.9).setStrokeStyle(1, 0x334155, 0.8);
    this.hpBarFill = scene.add.rectangle(-barWidth / 2, barY, barWidth, 3, config.accentColor, 1).setOrigin(0, 0.5);
    this.hpBarBg.setVisible(false);
    this.hpBarFill.setVisible(false);

    this.container = scene.add.container(start.x, start.y, [
      shadow,
      this.chassisGroup,
      this.hpBarBg,
      this.hpBarFill,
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
    this.primaryShape.setFillStyle(0xffffff, 0.9);

    const ratio = Math.max(0, this.health.getHp() / this.health.getMaxHp());
    const fullWidth = this.config.bodyRadius * 2.2;
    this.hpBarBg.setVisible(true);
    this.hpBarFill.setVisible(true);
    this.hpBarFill.width = fullWidth * ratio;

    return { applied: true, died: result.died };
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
