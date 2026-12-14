import Phaser from 'phaser';
import { getBossSpec, type BossCatalogSpec, type BossId } from '@neon-veil/shared';

/**
 * Multi-part procedural boss visual & physics entity for NEON VEIL boss encounters.
 * Distinct articulated geometry for THE WARDEN and PHANTOM ZERO with shield dome,
 * vulnerability aura, reactor core, and damage flash states.
 */
export class BossEntity {
  public readonly spec: BossCatalogSpec;
  public readonly container: Phaser.GameObjects.Container;
  public readonly body: Phaser.Physics.Arcade.Body;
  public readonly bodyRadius = 32;

  private readonly chassisGroup: Phaser.GameObjects.Container;
  private readonly coreShape: Phaser.GameObjects.Shape;
  private readonly shieldDome: Phaser.GameObjects.Arc;
  private readonly vulnRing: Phaser.GameObjects.Arc;
  private readonly hullShapes: Phaser.GameObjects.Shape[] = [];
  private flashUntilMs = 0;

  constructor(scene: Phaser.Scene, bossId: BossId, x: number, y: number) {
    this.spec = getBossSpec(bossId);

    const shadow = scene.add.ellipse(0, 28, 72, 24, 0x020409, 0.78);
    this.chassisGroup = scene.add.container(0, 0);

    if (bossId === 'the_warden') {
      const hull = scene.add
        .polygon(
          0,
          0,
          [-26, -24, 18, -28, 30, -12, 30, 12, 18, 28, -26, 24, -32, 0],
          0x1b1124,
        )
        .setStrokeStyle(2.8, this.spec.accentColor, 0.95);
      const pauldronL = scene.add
        .rectangle(-10, -28, 22, 12, 0x2c142c)
        .setStrokeStyle(1.8, 0xfbbf24, 0.9);
      const pauldronR = scene.add
        .rectangle(-10, 28, 22, 12, 0x2c142c)
        .setStrokeStyle(1.8, 0xfbbf24, 0.9);
      const mortarL = scene.add
        .rectangle(16, -22, 18, 7, 0x475569)
        .setStrokeStyle(1.2, this.spec.accentColor, 0.9);
      const mortarR = scene.add
        .rectangle(16, 22, 18, 7, 0x475569)
        .setStrokeStyle(1.2, this.spec.accentColor, 0.9);
      const cannon = scene.add
        .rectangle(26, 0, 22, 10, 0x334155)
        .setStrokeStyle(1.5, 0xffffff, 0.85);
      this.coreShape = scene.add
        .circle(2, 0, 11, this.spec.accentColor, 0.95)
        .setStrokeStyle(2, 0xfbbf24, 0.9);
      this.hullShapes.push(hull, pauldronL, pauldronR);
      this.chassisGroup.add([pauldronL, pauldronR, mortarL, mortarR, hull, cannon, this.coreShape]);
    } else {
      // PHANTOM ZERO experimental stealth mech
      const wingL = scene.add
        .polygon(0, 0, [-26, -34, 24, -8, -8, -6], 0x181336)
        .setStrokeStyle(2, this.spec.accentColor, 0.95);
      const wingR = scene.add
        .polygon(0, 0, [-26, 34, 24, 8, -8, 6], 0x181336)
        .setStrokeStyle(2, this.spec.accentColor, 0.95);
      const fuselage = scene.add
        .polygon(0, 0, [-22, -14, 32, 0, -22, 14, -12, 0], 0x0f172a)
        .setStrokeStyle(2.4, this.spec.secondaryColor, 0.98);
      const emitterL = scene.add
        .rectangle(20, -14, 16, 4, this.spec.secondaryColor, 0.95);
      const emitterR = scene.add
        .rectangle(20, 14, 16, 4, this.spec.secondaryColor, 0.95);
      this.coreShape = scene.add
        .circle(4, 0, 9, this.spec.secondaryColor, 0.95)
        .setStrokeStyle(2, 0xffffff, 0.95);
      this.hullShapes.push(wingL, wingR, fuselage);
      this.chassisGroup.add([wingL, wingR, emitterL, emitterR, fuselage, this.coreShape]);
    }

    this.shieldDome = scene.add
      .circle(0, 0, 46, this.spec.secondaryColor, 0.14)
      .setStrokeStyle(3, 0x38bdf8, 0.95)
      .setDepth(27)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);

    this.vulnRing = scene.add
      .circle(0, 0, 42, 0xfbbf24, 0.1)
      .setStrokeStyle(2.2, 0xfbbf24, 0.9)
      .setDepth(27)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);

    this.container = scene.add.container(x, y, [
      shadow,
      this.vulnRing,
      this.chassisGroup,
      this.shieldDome,
    ]);
    this.container.setDepth(25);
    this.container.setData('bossRef', this);

    scene.physics.add.existing(this.container);
    this.body = this.container.body as Phaser.Physics.Arcade.Body;
    this.body.setSize(58, 58);
    this.body.setOffset(-29, -29);
    this.body.setCollideWorldBounds(true);
  }

  public setFacingAngle(angleRad: number): void {
    this.chassisGroup.setRotation(angleRad);
  }

  public triggerDamageFlash(nowMs: number): void {
    this.flashUntilMs = nowMs + 95;
    for (const shape of this.hullShapes) {
      shape.setFillStyle(0xffffff, 0.9);
    }
  }

  public updateVisuals(nowMs: number, shieldActive: boolean, vulnerable: boolean): void {
    if (nowMs >= this.flashUntilMs) {
      const baseFill = this.spec.id === 'the_warden' ? 0x1b1124 : 0x16132e;
      for (const shape of this.hullShapes) {
        shape.setFillStyle(baseFill, 1);
      }
    }

    const pulse = 1 + Math.sin(nowMs * 0.008) * 0.12;
    this.coreShape.setScale(pulse);

    this.shieldDome.setVisible(shieldActive);
    if (shieldActive) {
      this.shieldDome.setScale(1 + Math.sin(nowMs * 0.012) * 0.05);
    }

    this.vulnRing.setVisible(vulnerable && !shieldActive);
    if (vulnerable && !shieldActive) {
      this.vulnRing.setScale(1 + Math.sin(nowMs * 0.014) * 0.07);
    }
  }

  public stop(): void {
    this.body.setVelocity(0, 0);
  }

  public destroy(): void {
    this.container.destroy(true);
  }
}
