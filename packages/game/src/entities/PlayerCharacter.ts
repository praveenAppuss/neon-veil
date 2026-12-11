import Phaser from 'phaser';
import type { MovementVector } from '../systems/InputController';

export const PLAYER_MOVE_SPEED = 240;

/**
 * Modular top-down futuristic player character with procedural cyber-runner
 * visuals and Arcade Physics collision body. Designed so sprite sheets can
 * replace the procedural rig in later stages without changing scene code.
 */
export class PlayerCharacter {
  public readonly container: Phaser.GameObjects.Container;
  public readonly body: Phaser.Physics.Arcade.Body;

  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly torsoGroup: Phaser.GameObjects.Container;
  private readonly leftFoot: Phaser.GameObjects.Rectangle;
  private readonly rightFoot: Phaser.GameObjects.Rectangle;
  private readonly visorGlow: Phaser.GameObjects.Arc;
  private animTimeMs = 0;
  private facingAngleRad = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.shadow = scene.add.ellipse(0, 12, 28, 12, 0x020409, 0.72);

    this.leftFoot = scene.add.rectangle(-6, 8, 6, 8, 0x334155).setStrokeStyle(1, 0x22d3ee, 0.5);
    this.rightFoot = scene.add.rectangle(6, 8, 6, 8, 0x334155).setStrokeStyle(1, 0x22d3ee, 0.5);

    this.torsoGroup = scene.add.container(0, 0);

    // Armored cyber-trench shoulders & core
    const cloak = scene.add
      .polygon(0, 0, [
        -12, -8,
        12, -8,
        14, 6,
        0, 12,
        -14, 6,
      ], 0x162033)
      .setStrokeStyle(1.5, 0x22d3ee, 0.9);

    const neuralSpine = scene.add.rectangle(0, 2, 4, 12, 0xa855f7, 0.95);
    const helm = scene.add.circle(0, -4, 8, 0x0b101d).setStrokeStyle(1.5, 0x38bdf8, 0.95);
    const visor = scene.add.rectangle(4, -4, 7, 4, 0x22d3ee, 1);
    this.visorGlow = scene.add
      .circle(4, -4, 14, 0x22d3ee, 0.16)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.torsoGroup.add([cloak, neuralSpine, helm, visor, this.visorGlow]);

    this.container = scene.add.container(x, y, [
      this.shadow,
      this.leftFoot,
      this.rightFoot,
      this.torsoGroup,
    ]);
    this.container.setDepth(25);

    scene.physics.add.existing(this.container);
    this.body = this.container.body as Phaser.Physics.Arcade.Body;
    this.body.setSize(26, 26);
    this.body.setOffset(-13, -13);
    this.body.setCollideWorldBounds(true);
  }

  public updateMovement(input: MovementVector, deltaMs: number, paused: boolean): void {
    if (paused) {
      this.stop();
      return;
    }

    this.body.setVelocity(input.x * PLAYER_MOVE_SPEED, input.y * PLAYER_MOVE_SPEED);
    this.animTimeMs += deltaMs;

    if (input.isMoving) {
      this.facingAngleRad = Math.atan2(input.y, input.x);
      this.torsoGroup.setRotation(this.facingAngleRad);

      const stride = Math.sin(this.animTimeMs * 0.016) * 4.5;
      this.leftFoot.y = 8 + stride;
      this.rightFoot.y = 8 - stride;
      this.torsoGroup.y = Math.abs(Math.cos(this.animTimeMs * 0.016)) * -1.8;
      this.visorGlow.setAlpha(0.24);
    } else {
      // Subtle idle breathing pulse
      const idleBreath = Math.sin(this.animTimeMs * 0.004) * 0.9;
      this.leftFoot.y = 8;
      this.rightFoot.y = 8;
      this.torsoGroup.y = idleBreath;
      this.visorGlow.setAlpha(0.14 + Math.sin(this.animTimeMs * 0.004) * 0.04);
    }
  }

  public stop(): void {
    this.body.setVelocity(0, 0);
  }

  public getPosition(): { x: number; y: number } {
    return { x: this.container.x, y: this.container.y };
  }

  public destroy(): void {
    this.container.destroy(true);
  }
}
