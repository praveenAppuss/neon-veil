import Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  DISTRICT_METADATA,
  SCENE_KEYS,
  type GameSettings,
} from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { PlayerCharacter } from '../entities/PlayerCharacter';
import { AtmosphereSystem } from '../systems/AtmosphereSystem';
import { CameraController } from '../systems/CameraController';
import { CombatSystem } from '../systems/CombatSystem';
import { InputController } from '../systems/InputController';
import { buildForgottenDistrictWorld } from '../world/ForgottenDistrictRenderer';
import { FORGOTTEN_DISTRICT_MAP } from '../world/forgottenDistrictMap';

/**
 * First playable cyberpunk district scene: THE FORGOTTEN DISTRICT.
 * Supports smooth 8-directional exploration, mouse aiming & ranged combat,
 * enemy AI patrols, obstacle/world collisions, camera tracking, and pause/restart.
 */
export class ForgottenDistrictScene extends Phaser.Scene {
  private bridge?: GameBridge;
  private player?: PlayerCharacter;
  private inputController?: InputController;
  private cameraController?: CameraController;
  private atmosphere?: AtmosphereSystem;
  private combatSystem?: CombatSystem;
  private paused = false;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: SCENE_KEYS.FORGOTTEN_DISTRICT });
  }

  public create(): void {
    this.paused = false;
    this.bridge = this.registry.get('bridge') as GameBridge | undefined;
    const settings = this.registry.get('settings') as GameSettings | undefined;

    const { worldWidth, worldHeight, playerSpawn } = FORGOTTEN_DISTRICT_MAP;
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.physics.world.resume();
    this.tweens.resumeAll();

    const colliders = buildForgottenDistrictWorld(this);

    this.player = new PlayerCharacter(this, playerSpawn.x, playerSpawn.y);
    this.physics.add.collider(this.player.container, colliders);

    this.inputController = new InputController(this);
    this.cameraController = new CameraController(this, this.player.container, {
      worldWidth,
      worldHeight,
    });
    this.atmosphere = new AtmosphereSystem(this, settings?.graphicsQuality ?? 'high');
    this.combatSystem = new CombatSystem(
      this,
      this.player,
      this.inputController,
      colliders,
      this.bridge,
      settings,
    );

    if (this.bridge) {
      const offPause = this.bridge.on(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, ({ paused }) => {
        this.setPausedState(paused, 'ui');
      });
      const offSettings = this.bridge.on(BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS, (nextSettings) => {
        this.atmosphere?.setQuality(nextSettings.graphicsQuality);
        this.combatSystem?.applySettings(nextSettings);
      });
      const offRestart = this.bridge.on(BRIDGE_EVENT_NAMES.UI_RESTART_DISTRICT, () => {
        this.scene.restart();
      });
      this.unsubscribers.push(offPause, offSettings, offRestart);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    this.bridge?.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, {
      scene: SCENE_KEYS.FORGOTTEN_DISTRICT,
    });
    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED, {
      districtId: DISTRICT_METADATA.FORGOTTEN_DISTRICT.id,
      districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
      sectorLabel: DISTRICT_METADATA.FORGOTTEN_DISTRICT.sectorLabel,
    });
    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, {
      paused: false,
      source: 'ui',
    });
    this.bridge?.emit(BRIDGE_EVENT_NAMES.ENGINE_READY, {
      activeScene: SCENE_KEYS.FORGOTTEN_DISTRICT,
      status: 'ready',
    });
  }

  public update(time: number, delta: number): void {
    if (!this.inputController || !this.player || !this.combatSystem) {
      return;
    }

    const isDead = this.combatSystem.playerHealth.isDead();

    if (!isDead && this.inputController.consumePausePressed()) {
      this.setPausedState(!this.paused, 'keyboard');
      return;
    }

    if (this.paused || isDead) {
      this.player.stop();
      this.combatSystem.update(time, true);
      return;
    }

    const movement = this.inputController.getMovementVector();
    this.player.updateMovement(
      movement,
      delta,
      false,
      time,
      this.combatSystem.playerHealth.isInvulnerable(time),
    );
    this.combatSystem.update(time, false);
    this.atmosphere?.update(delta);
  }

  public isPaused(): boolean {
    return this.paused;
  }

  private setPausedState(nextPaused: boolean, source: 'keyboard' | 'ui'): void {
    if (this.combatSystem?.playerHealth.isDead()) {
      return;
    }
    if (this.paused === nextPaused) {
      return;
    }

    this.paused = nextPaused;
    this.atmosphere?.setPaused(nextPaused);

    if (nextPaused) {
      this.player?.stop();
      this.inputController?.resetKeys();
      this.physics.world.pause();
      this.tweens.pauseAll();
    } else {
      this.physics.world.resume();
      this.tweens.resumeAll();
    }

    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, {
      paused: nextPaused,
      source,
    });
  }

  private cleanup(): void {
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe();
    }
    this.unsubscribers = [];
    this.combatSystem?.destroy();
    this.inputController?.destroy();
    this.cameraController?.destroy();
    this.atmosphere?.destroy();
    this.player?.destroy();
  }
}
