import Phaser from 'phaser';
import { PLAYER_MOVE_SPEED, type MovementVector } from '../systems/movementMath';

export { PLAYER_MOVE_SPEED };

/**
 * Modular top-down futuristic player character with procedural cyber-runner
 * visuals, weapon barrel aiming anchor, damage feedback, and Arcade Physics body.
 */
export class PlayerCharacter {
  public readonly container: Phaser.GameObjects.Container;
  public readonly body: Phaser.Physics.Arcade.Body;

  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly torsoGroup: Phaser.GameObjects.Container;
  private readonly cloak: Phaser.GameObjects.Polygon;
  private readonly weaponBarrel: Phaser.GameObjects.Rectangle;
  private readonly leftFoot: Phaser.GameObjects.Rectangle;
  private readonly rightFoot: Phaser.GameObjects.Rectangle;
  private readonly visorGlow: Phaser.GameObjects.Arc;
  private animTimeMs = 0;
  private facingAngleRad = 0;
  private damageFlashUntilMs = 0;
  private moveSpeed = PLAYER_MOVE_SPEED;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.shadow = scene.add.ellipse(0, 12, 28, 12, 0x020409, 0.72);

    this.leftFoot = scene.add.rectangle(-6, 8, 6, 8, 0x334155).setStrokeStyle(1, 0x22d3ee, 0.5);
    this.rightFoot = scene.add.rectangle(6, 8, 6, 8, 0x334155).setStrokeStyle(1, 0x22d3ee, 0.5);

    this.torsoGroup = scene.add.container(0, 0);

    this.cloak = scene.add
      .polygon(0, 0, [-12, -8, 12, -8, 14, 6, 0, 12, -14, 6], 0x162033)
      .setStrokeStyle(1.5, 0x22d3ee, 0.9);

    const neuralSpine = scene.add.rectangle(0, 2, 4, 12, 0xa855f7, 0.95);
    const helm = scene.add.circle(0, -4, 8, 0x0b101d).setStrokeStyle(1.5, 0x38bdf8, 0.95);
    const visor = scene.add.rectangle(4, -4, 7, 4, 0x22d3ee, 1);
    this.weaponBarrel = scene.add
      .rectangle(13, 3, 14, 4, 0x94a3b8)
      .setStrokeStyle(1, 0x22d3ee, 0.85);
    this.visorGlow = scene.add
      .circle(4, -4, 14, 0x22d3ee, 0.16)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.torsoGroup.add([
      this.cloak,
      neuralSpine,
      helm,
      visor,
      this.weaponBarrel,
      this.visorGlow,
    ]);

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

  public setAimTarget(worldX: number, worldY: number): number {
    this.facingAngleRad = Math.atan2(worldY - this.container.y, worldX - this.container.x);
    this.torsoGroup.setRotation(this.facingAngleRad);
    return this.facingAngleRad;
  }

  public getAimAngle(): number {
    return this.facingAngleRad;
  }

  public getMuzzleWorldPosition(): { x: number; y: number } {
    const barrelReach = 22;
    return {
      x: this.container.x + Math.cos(this.facingAngleRad) * barrelReach,
      y: this.container.y + Math.sin(this.facingAngleRad) * barrelReach,
    };
  }

  public setWeaponColor(accentColor: number): void {
    this.weaponBarrel.setStrokeStyle(1, accentColor, 0.95);
  }

  public setMoveSpeed(speed: number): void {
    this.moveSpeed = Math.max(80, speed);
  }

  public getMoveSpeed(): number {
    return this.moveSpeed;
  }

  public triggerDamageFeedback(nowMs: number, durationMs = 220): void {
    this.damageFlashUntilMs = nowMs + durationMs;
    this.cloak.setFillStyle(0xf43f5e, 0.85);
  }

  public updateMovement(
    input: MovementVector,
    deltaMs: number,
    paused: boolean,
    nowMs = 0,
    isInvulnerable = false,
  ): void {
    if (paused) {
      this.stop();
      return;
    }

    if (nowMs >= this.damageFlashUntilMs) {
      this.cloak.setFillStyle(0x162033, 1);
    }

    this.container.setAlpha(
      isInvulnerable ? (Math.floor(nowMs / 80) % 2 === 0 ? 0.55 : 0.95) : 1,
    );

    this.body.setVelocity(input.x * this.moveSpeed, input.y * this.moveSpeed);
    this.animTimeMs += deltaMs;

    if (input.isMoving) {
      const stride = Math.sin(this.animTimeMs * 0.016) * 4.5;
      this.leftFoot.y = 8 + stride;
      this.rightFoot.y = 8 - stride;
      this.torsoGroup.y = Math.abs(Math.cos(this.animTimeMs * 0.016)) * -1.8;
      this.visorGlow.setAlpha(0.24);
    } else {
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
