import Phaser from 'phaser';
import type { WeaponId } from '@neon-veil/shared';

export type ProjectileOwner = 'player' | 'enemy';

export interface SpawnProjectileParams {
  owner: ProjectileOwner;
  x: number;
  y: number;
  angleRad: number;
  speed: number;
  damage: number;
  radius: number;
  maxRangePx: number;
  color: number;
  trailColor: number;
  weaponId?: WeaponId;
  critMultiplier?: number;
}

export interface PooledProjectile {
  sprite: Phaser.GameObjects.Arc;
  body: Phaser.Physics.Arcade.Body;
  active: boolean;
  owner: ProjectileOwner;
  damage: number;
  weaponId?: WeaponId;
  critMultiplier?: number;
  color: number;
  trailColor: number;
  originX: number;
  originY: number;
  maxRangePx: number;
  maxRangeSq: number;
  angleRad: number;
  cosAngle: number;
  sinAngle: number;
}

const MAX_PROJECTILE_POOL = 72;

/**
 * Object-pooled projectile manager for player and enemy ranged attacks.
 * Uses squared-distance bounds and cached trigonometry to minimize per-frame GC/math overhead.
 */
export class ProjectileSystem {
  public readonly group: Phaser.Physics.Arcade.Group;
  private readonly pool: PooledProjectile[] = [];
  private readonly trailGraphics: Phaser.GameObjects.Graphics;
  private activeCount = 0;
  private hadTrailsLastFrame = false;

  constructor(scene: Phaser.Scene) {
    this.group = scene.physics.add.group({ runChildUpdate: false });
    this.trailGraphics = scene.add.graphics().setDepth(22).setBlendMode(Phaser.BlendModes.ADD);

    for (let i = 0; i < MAX_PROJECTILE_POOL; i += 1) {
      const sprite = scene.add.circle(-200, -200, 4, 0x22d3ee, 1).setDepth(26);
      sprite.setActive(false).setVisible(false);
      scene.physics.add.existing(sprite);
      this.group.add(sprite);

      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setEnable(false);
      body.setAllowGravity(false);

      const item: PooledProjectile = {
        sprite,
        body,
        active: false,
        owner: 'player',
        damage: 0,
        color: 0x22d3ee,
        trailColor: 0x38bdf8,
        originX: 0,
        originY: 0,
        maxRangePx: 600,
        maxRangeSq: 360000,
        angleRad: 0,
        cosAngle: 1,
        sinAngle: 0,
      };
      sprite.setData('projectileRef', item);
      this.pool.push(item);
    }
  }

  public spawn(params: SpawnProjectileParams): PooledProjectile | null {
    const item = this.pool.find((candidate) => !candidate.active);
    if (!item) {
      return null;
    }

    item.active = true;
    this.activeCount += 1;
    item.owner = params.owner;
    item.damage = params.damage;
    item.weaponId = params.weaponId;
    item.critMultiplier = params.critMultiplier;
    item.color = params.color;
    item.trailColor = params.trailColor;
    item.originX = params.x;
    item.originY = params.y;
    item.maxRangePx = params.maxRangePx;
    item.maxRangeSq = params.maxRangePx * params.maxRangePx;
    item.angleRad = params.angleRad;
    item.cosAngle = Math.cos(params.angleRad);
    item.sinAngle = Math.sin(params.angleRad);

    item.sprite
      .setPosition(params.x, params.y)
      .setRadius(params.radius)
      .setFillStyle(params.color, 1)
      .setStrokeStyle(1.5, 0xffffff, params.weaponId === 'energy_weapon' ? 0.9 : 0.45)
      .setActive(true)
      .setVisible(true);

    item.body.setEnable(true);
    item.body.setCircle(params.radius);
    item.body.setOffset(-params.radius, -params.radius);
    item.body.setVelocity(
      item.cosAngle * params.speed,
      item.sinAngle * params.speed,
    );

    return item;
  }

  public recycle(item: PooledProjectile): void {
    if (!item.active) {
      return;
    }
    item.active = false;
    this.activeCount = Math.max(0, this.activeCount - 1);
    item.body.setVelocity(0, 0);
    item.body.setEnable(false);
    item.sprite.setActive(false).setVisible(false).setPosition(-200, -200);
  }

  public update(): void {
    if (this.activeCount === 0) {
      if (this.hadTrailsLastFrame) {
        this.trailGraphics.clear();
        this.hadTrailsLastFrame = false;
      }
      return;
    }

    this.trailGraphics.clear();
    this.hadTrailsLastFrame = false;

    for (const item of this.pool) {
      if (!item.active) {
        continue;
      }

      const dx = item.sprite.x - item.originX;
      const dy = item.sprite.y - item.originY;
      if (dx * dx + dy * dy >= item.maxRangeSq) {
        this.recycle(item);
        continue;
      }

      const trailLength = item.weaponId === 'energy_weapon' ? 28 : 18;
      const tailX = item.sprite.x - item.cosAngle * trailLength;
      const tailY = item.sprite.y - item.sinAngle * trailLength;

      this.trailGraphics.lineStyle(
        item.weaponId === 'energy_weapon' ? 5 : 2.5,
        item.trailColor,
        0.55,
      );
      this.trailGraphics.lineBetween(tailX, tailY, item.sprite.x, item.sprite.y);
      this.hadTrailsLastFrame = true;
    }
  }

  public clearAll(): void {
    this.trailGraphics.clear();
    for (const item of this.pool) {
      this.recycle(item);
    }
  }

  public destroy(): void {
    this.clearAll();
    this.trailGraphics.destroy();
    for (const item of this.pool) {
      item.sprite.destroy();
    }
    this.pool.length = 0;
  }
}
