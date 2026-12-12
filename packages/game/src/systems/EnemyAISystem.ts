import Phaser from 'phaser';
import { ENEMY_ARCHETYPES, FORGOTTEN_DISTRICT_ENEMY_SPAWNS } from '../config/enemies';
import type { WaveEnemyEntry } from '../config/missions';
import { EnemyUnit } from '../entities/EnemyUnit';
import { getDistrictColliders, type RectArea } from '../world/forgottenDistrictMap';
import { hasLineOfSight, selectEnemyBehavior } from '../world/lineOfSight';
import type { CombatAudioSystem } from './CombatAudioSystem';
import type { CombatVfxSystem } from './CombatVfxSystem';
import type { ProjectileSystem } from './ProjectileSystem';

const NEARBY_THREAT_RADIUS = 480;
const LOS_CHECK_INTERVAL_MS = 120;

/**
 * Coordinates all enemy units in The Forgotten District:
 * patrol routes, line-of-sight detection, ranged positioning, chasing,
 * attacks, and return to patrol when the player breaks range.
 */
export class EnemyAISystem {
  public readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly enemies: EnemyUnit[] = [];
  private readonly obstacles: readonly RectArea[];
  private readonly projectiles: ProjectileSystem;
  private readonly vfx: CombatVfxSystem;
  private readonly audio: CombatAudioSystem;
  private readonly onEnemyDefeated?: () => void;
  private defeatedCount = 0;

  constructor(
    scene: Phaser.Scene,
    projectiles: ProjectileSystem,
    vfx: CombatVfxSystem,
    audio: CombatAudioSystem,
    options?: {
      spawnInitialUnits?: boolean;
      obstacles?: readonly RectArea[];
      onEnemyDefeated?: () => void;
    },
  ) {
    this.scene = scene;
    this.projectiles = projectiles;
    this.vfx = vfx;
    this.audio = audio;
    this.onEnemyDefeated = options?.onEnemyDefeated;
    this.obstacles = options?.obstacles ?? getDistrictColliders();
    this.group = scene.physics.add.group({ runChildUpdate: false });

    if (options?.spawnInitialUnits !== false) {
      for (const [index, spec] of FORGOTTEN_DISTRICT_ENEMY_SPAWNS.entries()) {
        const archetype = ENEMY_ARCHETYPES[spec.archetype];
        const unit = new EnemyUnit(scene, spec, archetype);
        // Stagger line-of-sight checks across frames so CPU cost stays smooth.
        unit.lastLosCheckMs = -index * 20;
        this.enemies.push(unit);
        this.group.add(unit.container);
      }
    }
  }

  public spawnWaveUnits(entries: readonly WaveEnemyEntry[], waveNumber: number): void {
    for (const [index, entry] of entries.entries()) {
      const archetype = ENEMY_ARCHETYPES[entry.archetype];
      const spec = {
        id: `wave-${waveNumber}-unit-${index}-${Date.now()}`,
        archetype: entry.archetype,
        waypoints: entry.waypoints.length > 0 ? entry.waypoints : [{ x: entry.x, y: entry.y }],
      };
      const unit = new EnemyUnit(this.scene, spec, archetype);
      unit.container.setPosition(entry.x, entry.y);
      unit.lastLosCheckMs = -(index % 6) * 20;
      this.enemies.push(unit);
      this.group.add(unit.container);
      this.vfx.spawnHitEffect(entry.x, entry.y, archetype.accentColor, 1.15);
    }
  }

  public update(nowMs: number, playerX: number, playerY: number, pausedOrDead: boolean): void {
    if (pausedOrDead) {
      for (const enemy of this.enemies) {
        enemy.stop();
      }
      return;
    }

    for (const enemy of this.enemies) {
      if (enemy.health.isDead()) {
        continue;
      }

      enemy.updateVisualState(nowMs);

      const ex = enemy.container.x;
      const ey = enemy.container.y;
      const dist = Phaser.Math.Distance.Between(ex, ey, playerX, playerY);

      if (dist <= enemy.config.detectionRadius * 1.3 && nowMs - enemy.lastLosCheckMs >= LOS_CHECK_INTERVAL_MS) {
        enemy.cachedLos = hasLineOfSight(ex, ey, playerX, playerY, this.obstacles);
        enemy.lastLosCheckMs = nowMs;
      } else if (dist > enemy.config.detectionRadius * 1.3) {
        enemy.cachedLos = false;
      }

      const nextState = selectEnemyBehavior({
        distanceToPlayer: dist,
        detectionRadius: enemy.config.detectionRadius,
        attackRange: enemy.config.attackRange,
        preferredMinRange: enemy.config.preferredMinRange,
        hasLineOfSight: enemy.cachedLos,
        wasAlerted: enemy.alerted,
      });

      enemy.behaviorState = nextState;

      if (nextState === 'patrol') {
        enemy.alerted = false;
        this.runPatrol(enemy);
        continue;
      }

      if (!enemy.alerted) {
        this.audio.trigger('enemy_alert');
      }
      enemy.alerted = true;
      const angleToPlayer = Math.atan2(playerY - ey, playerX - ex);
      enemy.setFacingAngle(angleToPlayer);

      if (nextState === 'chase') {
        if (dist <= 320) {
          this.audio.trigger('enemy_move');
        }
        this.moveTowards(enemy, playerX, playerY, enemy.config.moveSpeed);
      } else if (nextState === 'retreat') {
        // Cyber Soldier & ranged units back up to maintain attack distance.
        const awayX = ex - Math.cos(angleToPlayer) * 120;
        const awayY = ey - Math.sin(angleToPlayer) * 120;
        this.moveTowards(enemy, awayX, awayY, enemy.config.moveSpeed * 0.85);
        this.tryEnemyAttack(enemy, nowMs, angleToPlayer);
      } else {
        enemy.stop();
        this.tryEnemyAttack(enemy, nowMs, angleToPlayer);
      }
    }
  }

  public handleEnemyHit(
    enemy: EnemyUnit,
    damage: number,
    knockbackVx: number,
    knockbackVy: number,
    nowMs: number,
  ): boolean {
    if (enemy.health.isDead()) {
      return false;
    }

    const result = enemy.applyDamage(damage, nowMs);
    if (!result.applied) {
      return false;
    }

    enemy.body.setVelocity(knockbackVx, knockbackVy);

    if (result.died) {
      this.defeatedCount += 1;
      this.audio.trigger('enemy_destroyed');
      this.vfx.spawnExplosion(
        enemy.container.x,
        enemy.container.y,
        enemy.config.accentColor,
        enemy.config.id === 'heavy_unit' ? 1.35 : 0.95,
      );
      this.vfx.shakeCamera(enemy.config.id === 'heavy_unit' ? 0.006 : 0.003, 120);
      this.removeEnemy(enemy);
      this.onEnemyDefeated?.();
      return true;
    }

    this.audio.trigger('enemy_damage');
    return false;
  }

  public getSummary(playerX: number, playerY: number): {
    nearbyCount: number;
    totalAlive: number;
    defeatedCount: number;
  } {
    let nearbyCount = 0;
    for (const enemy of this.enemies) {
      if (enemy.health.isDead()) {
        continue;
      }
      const dist = Phaser.Math.Distance.Between(
        playerX,
        playerY,
        enemy.container.x,
        enemy.container.y,
      );
      if (dist <= NEARBY_THREAT_RADIUS) {
        nearbyCount += 1;
      }
    }

    return {
      nearbyCount,
      totalAlive: this.enemies.length,
      defeatedCount: this.defeatedCount,
    };
  }

  public destroy(): void {
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.enemies.length = 0;
    this.group.clear(false, false);
  }

  private runPatrol(enemy: EnemyUnit): void {
    if (enemy.waypoints.length === 0) {
      enemy.stop();
      return;
    }
    const target = enemy.waypoints[enemy.waypointIndex];
    const dist = Phaser.Math.Distance.Between(
      enemy.container.x,
      enemy.container.y,
      target.x,
      target.y,
    );

    if (dist <= 12) {
      enemy.waypointIndex = (enemy.waypointIndex + 1) % enemy.waypoints.length;
    }

    const nextTarget = enemy.waypoints[enemy.waypointIndex];
    const angle = Math.atan2(nextTarget.y - enemy.container.y, nextTarget.x - enemy.container.x);
    enemy.setFacingAngle(angle);
    this.moveTowards(enemy, nextTarget.x, nextTarget.y, enemy.config.moveSpeed * 0.65);
  }

  private moveTowards(enemy: EnemyUnit, targetX: number, targetY: number, speed: number): void {
    const angle = Math.atan2(targetY - enemy.container.y, targetX - enemy.container.x);
    enemy.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  private tryEnemyAttack(enemy: EnemyUnit, nowMs: number, angleToPlayer: number): void {
    if (nowMs - enemy.lastAttackTimeMs < enemy.config.attackCooldownMs) {
      return;
    }

    // Double check line-of-sight right before firing so enemies never shoot through walls.
    const clearShot = hasLineOfSight(
      enemy.container.x,
      enemy.container.y,
      enemy.container.x + Math.cos(angleToPlayer) * enemy.config.attackRange,
      enemy.container.y + Math.sin(angleToPlayer) * enemy.config.attackRange,
      this.obstacles,
    );
    if (!clearShot) {
      return;
    }

    enemy.lastAttackTimeMs = nowMs;
    const muzzleDist = enemy.config.bodyRadius + 8;
    const spawnX = enemy.container.x + Math.cos(angleToPlayer) * muzzleDist;
    const spawnY = enemy.container.y + Math.sin(angleToPlayer) * muzzleDist;

    this.vfx.spawnMuzzleFlash(spawnX, spawnY, angleToPlayer, enemy.config.projectileColor, 7);
    this.audio.trigger('enemy_attack');

    this.projectiles.spawn({
      owner: 'enemy',
      x: spawnX,
      y: spawnY,
      angleRad: angleToPlayer,
      speed: enemy.config.projectileSpeed,
      damage: enemy.config.attackDamage,
      radius: enemy.config.projectileRadius,
      maxRangePx: enemy.config.attackRange + 90,
      color: enemy.config.projectileColor,
      trailColor: enemy.config.accentColor,
    });
  }

  private removeEnemy(enemy: EnemyUnit): void {
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) {
      this.enemies.splice(idx, 1);
    }
    this.group.remove(enemy.container, false, false);
    this.scene.time.delayedCall(0, () => {
      enemy.destroy();
    });
  }
}
