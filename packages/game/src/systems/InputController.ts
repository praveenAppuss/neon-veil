import Phaser from 'phaser';
import type { WeaponId } from '@neon-veil/shared';
import { WEAPON_SLOT_MAP } from '../config/weapons';
import { computeNormalizedMovementVector, type MovementVector } from './movementMath';

export { computeNormalizedMovementVector, type MovementVector };

interface WasdKeys {
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

interface CombatKeys {
  slot1: Phaser.Input.Keyboard.Key;
  slot2: Phaser.Input.Keyboard.Key;
  slot3: Phaser.Input.Keyboard.Key;
  reload: Phaser.Input.Keyboard.Key;
}

/**
 * Manages WASD, Arrow-key movement, mouse aiming/firing, weapon hotkeys,
 * reload trigger, and Escape pause edge triggers with clean teardown.
 */
export class InputController {
  private readonly scene: Phaser.Scene;
  private readonly cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly wasd?: WasdKeys;
  private readonly combatKeys?: CombatKeys;
  private readonly escapeKey?: Phaser.Input.Keyboard.Key;
  private fireQueuedFromPointerDown = false;

  private readonly onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (pointer.leftButtonDown()) {
      this.fireQueuedFromPointerDown = true;
    }
  };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const keyboard = scene.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.wasd = {
        w: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
      this.combatKeys = {
        slot1: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        slot2: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        slot3: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        reload: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      };
      this.escapeKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    }

    scene.input.on('pointerdown', this.onPointerDown);
  }

  public getMovementVector(): MovementVector {
    const up = Boolean(this.wasd?.w.isDown || this.cursors?.up.isDown);
    const down = Boolean(this.wasd?.s.isDown || this.cursors?.down.isDown);
    const left = Boolean(this.wasd?.a.isDown || this.cursors?.left.isDown);
    const right = Boolean(this.wasd?.d.isDown || this.cursors?.right.isDown);

    return computeNormalizedMovementVector(up, down, left, right);
  }

  public getAimWorldPoint(): { x: number; y: number } {
    const pointer = this.scene.input.activePointer;
    const camera = this.scene.cameras.main;
    const worldPoint = camera.getWorldPoint(pointer.x, pointer.y);
    return { x: worldPoint.x, y: worldPoint.y };
  }

  public isFiringRequested(automatic: boolean): boolean {
    const pointer = this.scene.input.activePointer;
    const queued = this.fireQueuedFromPointerDown;
    this.fireQueuedFromPointerDown = false;

    if (automatic) {
      return queued || (pointer.isDown && pointer.leftButtonDown());
    }
    return queued;
  }

  public consumeSlotSwitch(): 1 | 2 | 3 | null {
    if (!this.combatKeys) {
      return null;
    }
    if (Phaser.Input.Keyboard.JustDown(this.combatKeys.slot1)) {
      return 1;
    }
    if (Phaser.Input.Keyboard.JustDown(this.combatKeys.slot2)) {
      return 2;
    }
    if (Phaser.Input.Keyboard.JustDown(this.combatKeys.slot3)) {
      return 3;
    }
    return null;
  }

  public consumeWeaponSwitch(): WeaponId | null {
    const slot = this.consumeSlotSwitch();
    return slot ? WEAPON_SLOT_MAP[slot] : null;
  }

  public consumeReloadPressed(): boolean {
    if (!this.combatKeys) {
      return false;
    }
    return Phaser.Input.Keyboard.JustDown(this.combatKeys.reload);
  }

  public consumePausePressed(): boolean {
    if (!this.escapeKey) {
      return false;
    }
    return Phaser.Input.Keyboard.JustDown(this.escapeKey);
  }

  public resetKeys(): void {
    this.fireQueuedFromPointerDown = false;
    this.wasd?.w.reset();
    this.wasd?.a.reset();
    this.wasd?.s.reset();
    this.wasd?.d.reset();
    this.cursors?.up.reset();
    this.cursors?.down.reset();
    this.cursors?.left.reset();
    this.cursors?.right.reset();
    this.combatKeys?.slot1.reset();
    this.combatKeys?.slot2.reset();
    this.combatKeys?.slot3.reset();
    this.combatKeys?.reload.reset();
  }

  public destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown);
    this.wasd?.w.destroy();
    this.wasd?.a.destroy();
    this.wasd?.s.destroy();
    this.wasd?.d.destroy();
    this.combatKeys?.slot1.destroy();
    this.combatKeys?.slot2.destroy();
    this.combatKeys?.slot3.destroy();
    this.combatKeys?.reload.destroy();
    this.escapeKey?.destroy();
  }
}
