import Phaser from 'phaser';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';

export class PreloaderScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.PRELOADER });
  }

  preload(): void {
    const bridge = this.registry.get('bridge') as GameBridge | undefined;
    bridge?.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, { scene: SCENE_KEYS.PRELOADER });

    const { width, height } = this.scale;
    const barWidth = Math.min(360, width * 0.55);
    const barHeight = 8;
    const barX = (width - barWidth) / 2;
    const barY = height / 2 + 12;

    this.add
      .text(width / 2, height / 2 - 20, 'INITIALIZING NEURAL MESH...', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#22D3EE',
      })
      .setOrigin(0.5);

    this.add.rectangle(width / 2, barY, barWidth, barHeight, 0x111827).setStrokeStyle(1, 0x334155);
    const fill = this.add.rectangle(barX, barY, 0, barHeight - 2, 0x22d3ee).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      fill.width = barWidth * value;
      bridge?.emit(BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS, {
        progress: value,
        currentAsset: 'core-shell',
      });
    });

    this.load.on('complete', () => {
      bridge?.emit(BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS, {
        progress: 1,
        currentAsset: 'complete',
      });
    });
  }

  create(): void {
    // Emit completion when no external files are queued yet.
    const bridge = this.registry.get('bridge') as GameBridge | undefined;
    bridge?.emit(BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS, {
      progress: 1,
      currentAsset: 'engine-core',
    });

    const targetScene =
      (this.registry.get('initialScene') as string | undefined) ?? SCENE_KEYS.MAIN_MENU;
    this.scene.start(targetScene);
  }
}
