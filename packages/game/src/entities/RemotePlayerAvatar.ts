import type Phaser from 'phaser';
import type { CoopPlayerCombatState, PlayerAnimationState } from '@neon-veil/shared';

export function interpolateRemotePosition(
  current: number,
  target: number,
  factor: number,
): number {
  return current + (target - current) * Math.max(0, Math.min(1, factor));
}

const TEAM_COLORS = [0xa855f7, 0x10b981, 0xf59e0b, 0x38bdf8] as const;

/**
 * Procedural top-down cooperative teammate avatar with smooth position/rotation
 * interpolation, stride animation, connection indicator, and health bar.
 */
export class RemotePlayerAvatar {
  public readonly playerId: string;
  public readonly container: Phaser.GameObjects.Container;

  private readonly torsoGroup: Phaser.GameObjects.Container;
  private readonly cloak: Phaser.GameObjects.Polygon;
  private readonly leftFoot: Phaser.GameObjects.Rectangle;
  private readonly rightFoot: Phaser.GameObjects.Rectangle;
  private readonly nameLabel: Phaser.GameObjects.Text;
  private readonly hpFill: Phaser.GameObjects.Rectangle;

  private targetX: number;
  private targetY: number;
  private targetAngleRad: number;
  private animState: PlayerAnimationState = 'idle';
  private animTimeMs = 0;
  private isDead = false;
  private connected = true;

  constructor(scene: Phaser.Scene, initial: CoopPlayerCombatState, colorIndex = 0) {
    this.playerId = initial.playerId;
    this.targetX = initial.x;
    this.targetY = initial.y;
    this.targetAngleRad = initial.angleRad;
    this.animState = initial.animState;
    this.isDead = initial.isDead;
    this.connected = initial.connected;

    const accent = TEAM_COLORS[colorIndex % TEAM_COLORS.length];

    const shadow = scene.add.ellipse(0, 12, 28, 12, 0x020409, 0.72);
    this.leftFoot = scene.add.rectangle(-6, 8, 6, 8, 0x334155).setStrokeStyle(1, accent, 0.6);
    this.rightFoot = scene.add.rectangle(6, 8, 6, 8, 0x334155).setStrokeStyle(1, accent, 0.6);

    this.torsoGroup = scene.add.container(0, 0);
    this.cloak = scene.add
      .polygon(0, 0, [-12, -8, 12, -8, 14, 6, 0, 12, -14, 6], 0x1e1b4b)
      .setStrokeStyle(1.6, accent, 0.95);
    const helm = scene.add.circle(0, -4, 8, 0x0b101d).setStrokeStyle(1.5, accent, 0.95);
    const visor = scene.add.rectangle(4, -4, 7, 4, accent, 1);
    const barrel = scene.add.rectangle(13, 3, 14, 4, 0x94a3b8).setStrokeStyle(1, accent, 0.85);
    this.torsoGroup.add([this.cloak, helm, visor, barrel]);

    this.nameLabel = scene.add
      .text(0, -28, initial.displayName, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#E2E8F0',
        backgroundColor: '#050812CC',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5);

    const hpBg = scene.add.rectangle(0, -18, 34, 4, 0x0f172a, 0.9);
    this.hpFill = scene.add.rectangle(-17, -18, 34, 4, accent, 1).setOrigin(0, 0.5);

    this.container = scene.add.container(initial.x, initial.y, [
      shadow,
      this.leftFoot,
      this.rightFoot,
      this.torsoGroup,
      hpBg,
      this.hpFill,
      this.nameLabel,
    ]);
    this.container.setDepth(24);
    this.syncState(initial);
  }

  public syncState(next: CoopPlayerCombatState): void {
    this.targetX = next.x;
    this.targetY = next.y;
    this.targetAngleRad = next.angleRad;
    this.animState = next.animState;
    this.isDead = next.isDead;
    this.connected = next.connected;

    const ratio = Math.max(0, Math.min(1, next.hp / Math.max(1, next.maxHp)));
    this.hpFill.setDisplaySize(Math.round(34 * ratio), 4);
    this.nameLabel.setText(next.connected ? next.displayName : `${next.displayName} [OFF]`);
    this.container.setAlpha(next.isDead ? 0.35 : next.connected ? 0.96 : 0.45);
  }

  public update(deltaMs: number): void {
    const factor = Math.min(1, (deltaMs / 1000) * 14);
    this.container.x = interpolateRemotePosition(this.container.x, this.targetX, factor);
    this.container.y = interpolateRemotePosition(this.container.y, this.targetY, factor);
    this.torsoGroup.setRotation(this.targetAngleRad);

    this.animTimeMs += deltaMs;
    if (!this.isDead && this.connected && this.animState === 'moving') {
      const stride = Math.sin(this.animTimeMs * 0.016) * 3.5;
      this.leftFoot.setPosition(-6, 8 + stride);
      this.rightFoot.setPosition(6, 8 - stride);
    } else {
      this.leftFoot.setPosition(-6, 8);
      this.rightFoot.setPosition(6, 8);
    }
  }

  public destroy(): void {
    this.container.destroy(true);
  }
}
