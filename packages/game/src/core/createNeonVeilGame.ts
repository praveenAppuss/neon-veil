import Phaser from 'phaser';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import { GameBridge } from '../bridge/GameBridge';
import { createPhaserConfig } from '../config/gameConfig';
import { BootScene } from '../scenes/BootScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { PreloaderScene } from '../scenes/PreloaderScene';

export interface NeonVeilGameInstance {
  game: Phaser.Game;
  bridge: GameBridge;
  resize: (width: number, height: number) => void;
  destroy: () => void;
}

export interface CreateNeonVeilGameOptions {
  parent: HTMLElement | string;
  width?: number;
  height?: number;
  bridge?: GameBridge;
}

/**
 * Instantiates and mounts the Phaser 3 engine into a host DOM element
 * while wiring the typed React-Phaser event bridge.
 */
export function createNeonVeilGame(options: CreateNeonVeilGameOptions): NeonVeilGameInstance {
  const bridge = options.bridge ?? new GameBridge();
  const config = createPhaserConfig({
    parent: options.parent,
    width: options.width,
    height: options.height,
    scenes: [BootScene, PreloaderScene, MainMenuScene],
  });

  const game = new Phaser.Game(config);
  game.registry.set('bridge', bridge);

  const unsubscribeResize = bridge.on(BRIDGE_EVENT_NAMES.UI_RESIZE_REQUEST, ({ width, height }) => {
    if (width > 0 && height > 0) {
      game.scale.refresh();
    }
  });

  const unsubscribeNav = bridge.on(BRIDGE_EVENT_NAMES.UI_NAVIGATE_SCENE, ({ scene }) => {
    if (Object.values(SCENE_KEYS).includes(scene) && game.scene.getScene(scene)) {
      game.scene.start(scene);
    }
  });

  return {
    game,
    bridge,
    resize: (width: number, height: number) => {
      if (width > 0 && height > 0) {
        game.scale.refresh();
      }
    },
    destroy: () => {
      unsubscribeResize();
      unsubscribeNav();
      bridge.clear();
      game.destroy(true);
    },
  };
}
