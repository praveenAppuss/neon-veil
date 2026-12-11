import Phaser from 'phaser';

/**
 * Procedural cyberpunk combat visual effects: muzzle flashes, hit sparks,
 * enemy destruction bursts, and subtle camera recoil.
 */
export class CombatVfxSystem {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public spawnMuzzleFlash(x: number, y: number, angleRad: number, color: number, radius = 9): void {
    const flash = this.scene.add
      .circle(x, y, radius, color, 0.85)
      .setDepth(28)
      .setBlendMode(Phaser.BlendModes.ADD);

    const streak = this.scene.add
      .rectangle(
        x + Math.cos(angleRad) * 8,
        y + Math.sin(angleRad) * 8,
        16,
        3,
        color,
        0.9,
      )
      .setRotation(angleRad)
      .setDepth(28)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: [flash, streak],
      alpha: 0,
      scaleX: 1.4,
      scaleY: 1.4,
      duration: 85,
      onComplete: () => {
        flash.destroy();
        streak.destroy();
      },
    });
  }

  public spawnHitEffect(x: number, y: number, color: number, burstScale = 1): void {
    const ring = this.scene.add
      .circle(x, y, 7 * burstScale, color, 0.7)
      .setStrokeStyle(1.5, 0xffffff, 0.8)
      .setDepth(29)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: ring,
      scaleX: 2.1,
      scaleY: 2.1,
      alpha: 0,
      duration: 140,
      onComplete: () => ring.destroy(),
    });

    const sparkCount = 4;
    for (let i = 0; i < sparkCount; i += 1) {
      const angle = (Math.PI * 2 * i) / sparkCount + Math.random() * 0.6;
      const dist = (14 + Math.random() * 14) * burstScale;
      const spark = this.scene.add.rectangle(x, y, 5, 2, color, 0.95).setRotation(angle).setDepth(29);

      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        duration: 160,
        onComplete: () => spark.destroy(),
      });
    }
  }

  public spawnExplosion(x: number, y: number, primaryColor: number, scale = 1): void {
    const core = this.scene.add
      .circle(x, y, 14 * scale, 0xffffff, 0.9)
      .setDepth(30)
      .setBlendMode(Phaser.BlendModes.ADD);

    const shockwave = this.scene.add
      .circle(x, y, 16 * scale, primaryColor, 0.25)
      .setStrokeStyle(2.5, primaryColor, 0.95)
      .setDepth(30)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: core,
      scaleX: 2.2,
      scaleY: 2.2,
      alpha: 0,
      duration: 210,
      onComplete: () => core.destroy(),
    });

    this.scene.tweens.add({
      targets: shockwave,
      scaleX: 3.1,
      scaleY: 3.1,
      alpha: 0,
      duration: 320,
      onComplete: () => shockwave.destroy(),
    });

    const debrisCount = 8;
    for (let i = 0; i < debrisCount; i += 1) {
      const angle = (Math.PI * 2 * i) / debrisCount + Math.random() * 0.4;
      const dist = (28 + Math.random() * 26) * scale;
      const shard = this.scene.add
        .rectangle(x, y, 6 * scale, 3 * scale, i % 2 === 0 ? primaryColor : 0xf43f5e, 0.95)
        .setRotation(angle)
        .setDepth(30);

      this.scene.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        duration: 280 + Math.random() * 100,
        onComplete: () => shard.destroy(),
      });
    }
  }

  public shakeCamera(intensity = 0.004, durationMs = 110): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }
}
