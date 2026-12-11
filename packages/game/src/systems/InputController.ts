import Phaser from 'phaser';
import { computeNormalizedMovementVector, type MovementVector } from './movementMath';

export { computeNormalizedMovementVector, type MovementVector };

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

/**
 * Manages WASD, Arrow-key movement, and Escape pause edge triggers
 * with explicit teardown to prevent listener leaks.
 */
export class InputController {
  private readonly cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd?: WasdKeys;
  private readonly escapeKey?: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      return;
    }

    this.cursors = keyboard.createCursorKeys();
    this.wasd = {
      w: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  public getMovementVector(): MovementVector {
    const up = Boolean(this.wasd?.w.isDown || this.cursors?.up.isDown);
    const down = Boolean(this.wasd?.s.isDown || this.cursors?.down.isDown);
    const left = Boolean(this.wasd?.a.isDown || this.cursors?.left.isDown);
    const right = Boolean(this.wasd?.d.isDown || this.cursors?.right.isDown);

    return computeNormalizedMovementVector(up, down, left, right);
  }

  public consumePausePressed(): boolean {
    if (!this.escapeKey) {
      return false;
    }
    return Phaser.Input.Keyboard.JustDown(this.escapeKey);
  }

  public resetKeys(): void {
    this.wasd?.w.reset();
    this.wasd?.a.reset();
    this.wasd?.s.reset();
    this.wasd?.d.reset();
    this.cursors?.up.reset();
    this.cursors?.down.reset();
    this.cursors?.left.reset();
    this.cursors?.right.reset();
  }

  public destroy(): void {
    this.wasd?.w.destroy();
    this.wasd?.a.destroy();
    this.wasd?.s.destroy();
    this.wasd?.d.destroy();
    this.escapeKey?.destroy();
  }
}
