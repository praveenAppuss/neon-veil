import Phaser from 'phaser';

/**
 * Procedural cyberpunk combat visual effects: muzzle flashes, hit sparks,
 * enemy destruction bursts, and subtle camera recoil.
 */
export class CombatVfxSystem {
  private readonly scene: Phaser.Scene;
  private reducedMotion = false;
  private destroyed = false;

  constructor(scene: Phaser.Scene, reducedMotion = false) {
    this.scene = scene;
    this.reducedMotion = reducedMotion;
  }

  public setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
  }

  public isReducedMotion(): boolean {
    return this.reducedMotion;
  }

  public destroy(): void {
    this.destroyed = true;
  }

  private canEmit(): boolean {
    return !this.destroyed && Boolean(this.scene.sys?.isActive());
  }

  public spawnMuzzleFlash(x: number, y: number, angleRad: number, color: number, radius = 9): void {
    if (!this.canEmit()) {
      return;
    }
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
    if (!this.canEmit()) {
      return;
    }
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

    if (this.reducedMotion) {
      return;
    }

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
    if (!this.canEmit()) {
      return;
    }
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

    if (this.reducedMotion) {
      return;
    }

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
    if (this.reducedMotion) {
      return;
    }
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  public flashScreen(color = 0x22d3ee, alpha = 0.16, durationMs = 160): void {
    if (this.reducedMotion) {
      return;
    }
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    const clampedAlpha = Math.max(0.05, Math.min(0.45, alpha));
    this.scene.cameras.main.flash(durationMs, Math.round(r * clampedAlpha), Math.round(g * clampedAlpha), Math.round(b * clampedAlpha));
  }

  public spawnDamagePopup(x: number, y: number, damage: number, isCritical: boolean): void {
    if (!this.canEmit()) {
      return;
    }
    const label = this.scene.add
      .text(x, y, isCritical ? `${damage}!` : `${damage}`, {
        fontFamily: 'monospace',
        fontSize: isCritical ? '14px' : '11px',
        fontStyle: 'bold',
        color: isCritical ? '#FBBF24' : '#67E8F9',
        stroke: '#05070C',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(32);

    if (this.reducedMotion) {
      this.scene.time.delayedCall(280, () => label.destroy());
      return;
    }

    this.scene.tweens.add({
      targets: label,
      y: y - 24,
      alpha: 0,
      duration: 420,
      onComplete: () => label.destroy(),
    });
  }

  public spawnLevelUpAura(x: number, y: number): void {
    if (!this.canEmit()) {
      return;
    }
    const ring = this.scene.add
      .circle(x, y, 22, 0xa855f7, 0.2)
      .setStrokeStyle(2.5, 0x22d3ee, 0.95)
      .setDepth(31)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.scene.tweens.add({
      targets: ring,
      scaleX: this.reducedMotion ? 1.5 : 3.2,
      scaleY: this.reducedMotion ? 1.5 : 3.2,
      alpha: 0,
      duration: this.reducedMotion ? 260 : 520,
      onComplete: () => ring.destroy(),
    });
  }
}
