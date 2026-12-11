import Phaser from 'phaser';
import { GAME_DISPLAY_CONFIG } from '@neon-veil/shared';

export interface NeonVeilEngineConfigOptions {
  parent: HTMLElement | string;
  width?: number;
  height?: number;
  scenes: Phaser.Types.Scenes.SceneType[];
}

/**
 * Builds the canonical Phaser 3 game configuration from shared display constants.
 */
export function createPhaserConfig(
  options: NeonVeilEngineConfigOptions,
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: options.parent,
    width: options.width ?? GAME_DISPLAY_CONFIG.baseWidth,
    height: options.height ?? GAME_DISPLAY_CONFIG.baseHeight,
    backgroundColor: GAME_DISPLAY_CONFIG.backgroundColor,
    antialias: true,
    pixelArt: false,
    roundPixels: true,
    fps: {
      target: GAME_DISPLAY_CONFIG.maxFps,
      forceSetTimeOut: false,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      min: {
        width: GAME_DISPLAY_CONFIG.minWidth,
        height: GAME_DISPLAY_CONFIG.minHeight,
      },
      max: {
        width: 2560,
        height: 1440,
      },
    },
    scene: options.scenes,
  };
}
