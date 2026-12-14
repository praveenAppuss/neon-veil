import Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  DEFAULT_MISSION_ID,
  SCENE_KEYS,
  type EnvironmentId,
  type GameSettings,
  type SkillLevelsMap,
} from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { MissionInteractables } from '../entities/MissionInteractables';
import { PlayerCharacter } from '../entities/PlayerCharacter';
import { AtmosphereSystem } from '../systems/AtmosphereSystem';
import { audioManager } from '../systems/AudioManager';
import { CameraController } from '../systems/CameraController';
import { CombatSystem } from '../systems/CombatSystem';
import { CoopSyncController } from '../systems/CoopSyncController';
import { EnvironmentManager } from '../systems/EnvironmentManager';
import { InputController } from '../systems/InputController';
import { MissionManager } from '../systems/MissionManager';
import { WaveManager } from '../systems/WaveManager';

/**
 * First playable cyberpunk district scene: THE FORGOTTEN DISTRICT.
 * Integrates exploration, mouse-aimed combat, multi-type mission objectives,
 * configurable enemy wave progression, rewards, and pause/restart flows.
 */
export class ForgottenDistrictScene extends Phaser.Scene {
  private bridge?: GameBridge;
  private environmentManager?: EnvironmentManager;
  private player?: PlayerCharacter;
  private inputController?: InputController;
  private cameraController?: CameraController;
  private atmosphere?: AtmosphereSystem;
  private combatSystem?: CombatSystem;
  private coopSync?: CoopSyncController;
  private missionManager?: MissionManager;
  private waveManager?: WaveManager;
  private interactables?: MissionInteractables;
  private paused = false;
  private missionEnded = false;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: SCENE_KEYS.FORGOTTEN_DISTRICT });
  }

  public create(): void {
    this.paused = false;
    this.missionEnded = false;
    this.bridge = this.registry.get('bridge') as GameBridge | undefined;
    const settings = this.registry.get('settings') as GameSettings | undefined;
    const missionId = (this.registry.get('initialMissionId') as string | undefined) ?? DEFAULT_MISSION_ID;
    const priorXp = (this.registry.get('initialTotalXp') as number | undefined) ?? 0;
    const initialSkills = this.registry.get('initialSkills') as SkillLevelsMap | undefined;
    const initialLoadout = this.registry.get('initialLoadout') as
      | (import('@neon-veil/shared').WeaponId | null)[]
      | undefined;
    const initialWeaponUpgrades = this.registry.get('initialWeaponUpgrades') as
      | import('@neon-veil/shared').WeaponUpgradesMap
      | undefined;

    this.missionManager = new MissionManager(missionId, priorXp);
    const missionConfig = this.missionManager.getConfig();
    const environmentId =
      missionConfig.environmentId ??
      (this.registry.get('initialEnvironmentId') as EnvironmentId | undefined);

    this.environmentManager = new EnvironmentManager(this, environmentId, this.bridge);
    const envConfig = this.environmentManager.getConfig();
    const { worldWidth, worldHeight, playerSpawn } = envConfig;

    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.physics.world.resume();
    this.tweens.resumeAll();

    const colliders = this.environmentManager.getColliderGroup();

    this.player = new PlayerCharacter(this, playerSpawn.x, playerSpawn.y);
    this.physics.add.collider(this.player.container, colliders);

    this.inputController = new InputController(this);
    this.cameraController = new CameraController(this, this.player.container, {
      worldWidth,
      worldHeight,
    });
    this.atmosphere = new AtmosphereSystem(
      this,
      settings?.graphicsQuality ?? 'high',
      envConfig,
    );

    this.combatSystem = new CombatSystem(
      this,
      this.player,
      this.inputController,
      colliders,
      this.bridge,
      settings,
      {
        spawnInitialEnemies: false,
        obstacles: this.environmentManager.getStaticObstacles(),
        initialSkills,
        initialLoadout,
        initialWeaponUpgrades,
        onEnemyDefeated: () => {
          this.handleEnemyDefeated();
        },
        onBossDefeated: (bossId, xpBonus) => {
          this.handleBossDefeated(bossId, xpBonus);
        },
        onPlayerDied: () => {
          this.handlePlayerDied();
        },
      },
    );
    this.environmentManager.setVfxSystem(this.combatSystem.vfxSystem);

    if (settings) {
      audioManager.applySettings(settings);
    }
    audioManager.startAmbient(envConfig.id);
    if (missionConfig.bossEncounter) {
      this.combatSystem.spawnBoss(
        missionConfig.bossEncounter.bossId,
        missionConfig.bossEncounter.spawnX,
        missionConfig.bossEncounter.spawnY,
      );
      audioManager.transitionMusic('boss', 360);
    } else {
      audioManager.transitionMusic('gameplay', 420);
    }

    this.input.once('pointerdown', () => audioManager.unlock());
    this.input.keyboard?.once('keydown', () => audioManager.unlock());

    if (!settings?.reducedMotion) {
      this.cameras.main.fadeIn(260, 4, 7, 15);
    }

    const localPlayerId = this.registry.get('localPlayerId') as string | undefined;
    this.coopSync = new CoopSyncController(this, this.bridge, localPlayerId);

    this.interactables = new MissionInteractables(
      this,
      missionConfig,
      this.combatSystem.vfxSystem,
    );

    this.waveManager = new WaveManager(missionConfig.waves, {
      onSpawnWave: (wave) => {
        this.combatSystem?.enemyAISystem.spawnWaveUnits(wave.enemies, wave.waveNumber);
        const heavyCount = wave.enemies.filter((e) => e.archetype === 'heavy_unit').length;
        const isBossWave = heavyCount >= 2 || wave.waveNumber === missionConfig.waves.length;
        if (heavyCount > 0) {
          this.combatSystem?.audioSystem.trigger('alarm_warning');
        }
        audioManager.transitionMusic(isBossWave ? 'boss' : 'combat', 360);
      },
      onWaveStarted: (waveNumber, label) => {
        this.missionManager?.recordWaveStarted(waveNumber, label);
        this.syncMissionSnapshot();
      },
      onWaveCleared: (waveNumber, waveXpBonus) => {
        const completed = this.missionManager?.recordWaveCleared(waveNumber, waveXpBonus) ?? false;
        this.syncMissionSnapshot();
        if (completed) {
          this.finalizeMissionSuccess();
        } else {
          audioManager.transitionMusic('gameplay', 400);
        }
      },
    });

    this.missionManager.startMission(missionConfig.id, priorXp);
    this.waveManager.start();
    this.syncMissionSnapshot();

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
      const offStartMission = this.bridge.on(BRIDGE_EVENT_NAMES.UI_START_MISSION, ({ missionId: nextId }) => {
        this.registry.set('initialMissionId', nextId);
        this.scene.restart();
      });
      const offSkills = this.bridge.on(BRIDGE_EVENT_NAMES.UI_APPLY_SKILLS, (nextSkills) => {
        this.registry.set('initialSkills', nextSkills);
        this.combatSystem?.applySkillLevels(nextSkills);
      });
      const offLoadout = this.bridge.on(
        BRIDGE_EVENT_NAMES.UI_APPLY_LOADOUT,
        ({ equippedLoadout, weaponUpgrades }) => {
          this.registry.set('initialLoadout', equippedLoadout);
          this.registry.set('initialWeaponUpgrades', weaponUpgrades);
          this.combatSystem?.applyLoadout(equippedLoadout, weaponUpgrades);
        },
      );
      const offRemotePlayers = this.bridge.on(
        BRIDGE_EVENT_NAMES.UI_COOP_REMOTE_PLAYERS,
        ({ players }) => {
          this.coopSync?.syncRemotePlayers(players);
        },
      );
      this.unsubscribers.push(
        offPause,
        offSettings,
        offRestart,
        offStartMission,
        offSkills,
        offLoadout,
        offRemotePlayers,
      );
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);

    this.bridge?.emit(BRIDGE_EVENT_NAMES.SCENE_CHANGED, {
      scene: SCENE_KEYS.FORGOTTEN_DISTRICT,
    });
    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED, {
      districtId: envConfig.id,
      districtName: envConfig.name,
      sectorLabel: envConfig.sectorLabel,
      environmentId: envConfig.id,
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
    if (
      !this.inputController ||
      !this.player ||
      !this.combatSystem ||
      !this.missionManager ||
      !this.waveManager
    ) {
      return;
    }

    const isDead = this.combatSystem.playerHealth.isDead();

    if (!isDead && !this.missionEnded && this.inputController.consumePausePressed()) {
      this.setPausedState(!this.paused, 'keyboard');
      return;
    }

    if (this.paused || isDead || this.missionEnded) {
      this.player.stop();
      this.combatSystem.update(time, true);
      return;
    }

    const movement = this.inputController.getMovementVector();
    if (movement.isMoving) {
      this.combatSystem.audioSystem.trigger('player_step');
    }
    this.player.updateMovement(
      movement,
      delta,
      false,
      time,
      this.combatSystem.playerHealth.isInvulnerable(time),
    );
    this.combatSystem.update(time, false);
    this.atmosphere?.update(delta);
    this.coopSync?.update(delta);

    const syncPos = this.player.getPosition();
    const healthSnap = this.combatSystem.playerHealth.getSnapshot(time);
    this.coopSync?.emitLocalPlayerState({
      nowMs: time,
      x: syncPos.x,
      y: syncPos.y,
      vx: this.player.body.velocity.x,
      vy: this.player.body.velocity.y,
      angleRad: this.player.getAimAngle(),
      isMoving: movement.isMoving,
      hp: healthSnap.hp,
      maxHp: healthSnap.maxHp,
    });

    const prevWave = this.waveManager.getSnapshot();
    this.waveManager.update(delta, false);
    const nextWave = this.waveManager.getSnapshot();
    if (
      prevWave.status !== nextWave.status ||
      prevWave.intermissionSecondsRemaining !== nextWave.intermissionSecondsRemaining ||
      prevWave.currentWave !== nextWave.currentWave
    ) {
      this.syncMissionSnapshot();
    }

    const pos = this.player.getPosition();
    this.environmentManager?.update(delta, time, pos.x, pos.y, (dmg) => {
      this.combatSystem?.applyEnvironmentalDamage(dmg, time);
    });
    const reached = this.missionManager.updatePlayerPosition(pos.x, pos.y);
    if (reached.length > 0) {
      this.interactables?.markZonesReached(reached);
      this.syncMissionSnapshot();
      if (this.missionManager.getStatus() === 'completed') {
        this.finalizeMissionSuccess();
        return;
      }
    }

    this.interactables?.update(delta, pos.x, pos.y, {
      onCollectItem: (itemId) => {
        if (this.missionManager?.collectItem(itemId)) {
          this.combatSystem?.audioSystem.trigger('collect_item');
          this.syncMissionSnapshot();
          if (this.missionManager.getStatus() === 'completed') {
            this.finalizeMissionSuccess();
          }
        }
      },
      onActivatePoint: (pointId) => {
        if (this.missionManager?.activatePoint(pointId)) {
          this.combatSystem?.audioSystem.trigger('terminal_activate');
          this.combatSystem?.vfxSystem.flashScreen(0x10b981, 0.14, 150);
          this.syncMissionSnapshot();
          if (this.missionManager.getStatus() === 'completed') {
            this.finalizeMissionSuccess();
          }
        }
      },
    });
  }

  public isPaused(): boolean {
    return this.paused;
  }

  private handleEnemyDefeated(): void {
    if (!this.missionManager || !this.waveManager || this.missionEnded) {
      return;
    }
    const completedByKill = this.missionManager.recordEnemyEliminated();
    this.waveManager.recordEnemyDefeated();
    this.syncMissionSnapshot();

    if (completedByKill || this.missionManager.getStatus() === 'completed') {
      this.finalizeMissionSuccess();
    }
  }

  private handleBossDefeated(bossId: import('@neon-veil/shared').BossId, xpBonus: number): void {
    if (!this.missionManager || this.missionEnded) {
      return;
    }
    const completedByBoss = this.missionManager.recordBossDefeated(bossId, xpBonus);
    this.syncMissionSnapshot();

    if (completedByBoss || this.missionManager.getStatus() === 'completed') {
      this.finalizeMissionSuccess();
    }
  }

  private handlePlayerDied(): void {
    if (!this.missionManager || this.missionEnded) {
      return;
    }
    this.missionEnded = true;
    audioManager.transitionMusic('failure', 320);
    const failedPayload = this.missionManager.failMission('Neural Integrity Depleted');
    this.syncMissionSnapshot();
    if (failedPayload) {
      this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_FAILED, failedPayload);
    }
  }

  private finalizeMissionSuccess(): void {
    if (!this.missionManager || this.missionEnded) {
      return;
    }
    this.missionEnded = true;
    audioManager.transitionMusic('victory', 320);
    this.combatSystem?.vfxSystem.flashScreen(0x22d3ee, 0.18, 220);
    this.player?.stop();
    this.inputController?.resetKeys();
    this.combatSystem?.projectileSystem.clearAll();
    this.physics.world.pause();

    const completedPayload = this.missionManager.buildCompletedPayload();
    this.registry.set('initialTotalXp', completedPayload.totalPlayerXp);
    this.syncMissionSnapshot();
    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_COMPLETED, completedPayload);
  }

  private syncMissionSnapshot(): void {
    if (!this.missionManager || !this.waveManager || !this.bridge) {
      return;
    }
    this.missionManager.updateWaveSnapshot(this.waveManager.getSnapshot());
    const levelUp = this.missionManager.consumeLevelUpEvent();
    if (levelUp) {
      this.combatSystem?.audioSystem.trigger('player_level_up');
      const pos = this.player?.getPosition();
      if (pos) {
        this.combatSystem?.vfxSystem.spawnLevelUpAura(pos.x, pos.y);
      }
      this.bridge.emit(BRIDGE_EVENT_NAMES.GAME_LEVEL_UP, levelUp);
    }
    this.bridge.emit(BRIDGE_EVENT_NAMES.GAME_MISSION_UPDATED, this.missionManager.getSnapshot());
  }

  private setPausedState(nextPaused: boolean, source: 'keyboard' | 'ui'): void {
    if (this.combatSystem?.playerHealth.isDead() || this.missionEnded) {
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
    this.tweens.killAll();
    audioManager.stopAmbient();
    this.interactables?.destroy();
    this.coopSync?.destroy();
    this.combatSystem?.destroy();
    this.environmentManager?.destroy();
    this.inputController?.destroy();
    this.cameraController?.destroy();
    this.atmosphere?.destroy();
    this.player?.destroy();
  }
}
