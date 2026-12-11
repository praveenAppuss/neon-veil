import Phaser from 'phaser';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  create(): void {
    const bridge = this.registry.get('bridge') as GameBridge | undefined;
    bridge?.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, { scene: SCENE_KEYS.BOOT });
    this.scene.start(SCENE_KEYS.PRELOADER);
  }
}
