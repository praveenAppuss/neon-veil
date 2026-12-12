import Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  SCENE_KEYS,
  type EnvironmentId,
  type GameSettings,
  type SceneKey,
  type SkillLevelsMap,
  type WeaponId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import { GameBridge } from '../bridge/GameBridge';
import { createPhaserConfig } from '../config/gameConfig';
import { BootScene } from '../scenes/BootScene';
import { ForgottenDistrictScene } from '../scenes/ForgottenDistrictScene';
import { MainMenuScene } from '../scenes/MainMenuScene';
import { PreloaderScene } from '../scenes/PreloaderScene';
import { audioManager } from '../systems/AudioManager';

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
  initialScene?: SceneKey;
  initialSettings?: GameSettings;
  initialEnvironmentId?: EnvironmentId;
  initialMissionId?: string;
  initialTotalXp?: number;
  initialSkills?: SkillLevelsMap;
  initialLoadout?: (WeaponId | null)[];
  initialWeaponUpgrades?: WeaponUpgradesMap;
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
    scenes: [BootScene, PreloaderScene, MainMenuScene, ForgottenDistrictScene],
  });

  const game = new Phaser.Game(config);
  game.registry.set('bridge', bridge);
  game.registry.set('initialScene', options.initialScene ?? SCENE_KEYS.MAIN_MENU);
  if (options.initialSettings) {
    game.registry.set('settings', options.initialSettings);
  }
  if (options.initialEnvironmentId) {
    game.registry.set('initialEnvironmentId', options.initialEnvironmentId);
  }
  if (options.initialMissionId) {
    game.registry.set('initialMissionId', options.initialMissionId);
  }
  if (typeof options.initialTotalXp === 'number') {
    game.registry.set('initialTotalXp', options.initialTotalXp);
  }
  if (options.initialSkills) {
    game.registry.set('initialSkills', options.initialSkills);
  }
  if (options.initialLoadout) {
    game.registry.set('initialLoadout', options.initialLoadout);
  }
  if (options.initialWeaponUpgrades) {
    game.registry.set('initialWeaponUpgrades', options.initialWeaponUpgrades);
  }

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

  const unsubscribeSettings = bridge.on(BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS, (nextSettings) => {
    game.registry.set('settings', nextSettings);
    audioManager.applySettings(nextSettings);
  });

  const unsubscribeMusic = bridge.on(BRIDGE_EVENT_NAMES.UI_PLAY_MUSIC, ({ trackId }) => {
    audioManager.transitionMusic(trackId);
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
      unsubscribeSettings();
      unsubscribeMusic();
      audioManager.stopAmbient();
      bridge.clear();
      game.destroy(true);
    },
  };
}
