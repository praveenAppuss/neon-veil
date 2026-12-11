import Phaser from 'phaser';
import { BRIDGE_EVENT_NAMES, GAME_IDENTITY, SCENE_KEYS } from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';

/**
 * Stage 2 placeholder Main Menu backdrop scene.
 * Establishes cyberpunk atmospheric rendering and scale responsiveness
 * before Stage 4/5 menu and gameplay implementation.
 */
export class MainMenuScene extends Phaser.Scene {
  private gridGraphics?: Phaser.GameObjects.Graphics;
  private titleText?: Phaser.GameObjects.Text;
  private subtitleText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private pulseRing?: Phaser.GameObjects.Arc;

  constructor() {
    super({ key: SCENE_KEYS.MAIN_MENU });
  }

  create(): void {
    const bridge = this.registry.get('bridge') as GameBridge | undefined;
    bridge?.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, { scene: SCENE_KEYS.MAIN_MENU });

    this.gridGraphics = this.add.graphics();
    this.pulseRing = this.add
      .circle(0, 0, 140, 0x22d3ee, 0.04)
      .setStrokeStyle(1.5, 0xa855f7, 0.35);

    this.titleText = this.add
      .text(0, 0, GAME_IDENTITY.shortTitle, {
        fontFamily: 'monospace',
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#F8FAFC',
        letterSpacing: 8,
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(0, 0, GAME_IDENTITY.subtitle, {
        fontFamily: 'monospace',
        fontSize: '15px',
        color: '#22D3EE',
        letterSpacing: 6,
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(0, 0, 'PHASER 3 ENGINE ONLINE // STANDBY SHELL', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#94A3B8',
      })
      .setOrigin(0.5);

    this.layoutScene(this.scale.width, this.scale.height);

    this.tweens.add({
      targets: this.pulseRing,
      scaleX: 1.12,
      scaleY: 1.12,
      alpha: 0.7,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });

    bridge?.emit(BRIDGE_EVENT_NAMES.ENGINE_READY, {
      activeScene: SCENE_KEYS.MAIN_MENU,
      status: 'ready',
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private layoutScene(width: number, height: number): void {
    const cx = width / 2;
    const cy = height / 2;

    this.pulseRing?.setPosition(cx, cy - 8);
    this.titleText?.setPosition(cx, cy - 22);
    this.subtitleText?.setPosition(cx, cy + 20);
    this.statusText?.setPosition(cx, cy + 72);

    if (!this.gridGraphics) {
      return;
    }

    this.gridGraphics.clear();
    this.gridGraphics.lineStyle(1, 0x1e293b, 0.45);

    const cellSize = 48;
    for (let x = 0; x <= width; x += cellSize) {
      this.gridGraphics.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += cellSize) {
      this.gridGraphics.lineBetween(0, y, width, y);
    }

    // Subtle cyberpunk horizon glow accent
    this.gridGraphics.lineStyle(1.5, 0xa855f7, 0.28);
    this.gridGraphics.lineBetween(0, cy + 120, width, cy + 120);
  }
}
