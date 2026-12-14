import Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  DISTRICT_METADATA,
  type BossId,
  type CombatHudSnapshot,
  type GameSettings,
  type SkillLevelsMap,
  type WeaponId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { BossEntity } from '../entities/BossEntity';
import { EnemyUnit } from '../entities/EnemyUnit';
import { PLAYER_MOVE_SPEED, PlayerCharacter } from '../entities/PlayerCharacter';
import { BossSystem } from './BossSystem';
import { CombatAudioSystem } from './CombatAudioSystem';
import { CombatVfxSystem } from './CombatVfxSystem';
import { DamageSystem } from './DamageSystem';
import { EnemyAISystem } from './EnemyAISystem';
import { HealthSystem } from './HealthSystem';
import type { InputController } from './InputController';
import { PlayerStatsSystem } from './PlayerStatsSystem';
import { ProjectileSystem, type PooledProjectile } from './ProjectileSystem';
import { WeaponSystem } from './WeaponSystem';
import type { RectArea } from '../world/forgottenDistrictMap';

const HUD_SYNC_INTERVAL_MS = 100;

/**
 * Orchestrates player aiming, shooting, weapon switching/reloading,
 * projectile collisions, enemy AI, player health/death, and HUD sync.
 */
export class CombatSystem {
  public readonly playerStats: PlayerStatsSystem;
  public readonly playerHealth: HealthSystem;
  public readonly weaponSystem: WeaponSystem;
  public readonly projectileSystem: ProjectileSystem;
  public readonly enemyAISystem: EnemyAISystem;
  public readonly bossSystem: BossSystem;
  public readonly damageSystem: DamageSystem;
  public readonly vfxSystem: CombatVfxSystem;
  public readonly audioSystem: CombatAudioSystem;

  private readonly scene: Phaser.Scene;
  private readonly player: PlayerCharacter;
  private readonly input: InputController;
  private readonly bridge?: GameBridge;

  private lastHudSyncMs = -Infinity;
  private deathEmitted = false;
  private readonly onPlayerDied?: () => void;
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];

  constructor(
    scene: Phaser.Scene,
    player: PlayerCharacter,
    input: InputController,
    worldColliders: Phaser.Physics.Arcade.StaticGroup,
    bridge?: GameBridge,
    settings?: GameSettings,
    options?: {
      spawnInitialEnemies?: boolean;
      obstacles?: readonly RectArea[];
      initialSkills?: SkillLevelsMap;
      initialLoadout?: (WeaponId | null)[];
      initialWeaponUpgrades?: WeaponUpgradesMap;
      onEnemyDefeated?: () => void;
      onBossDefeated?: (bossId: BossId, xpBonus: number) => void;
      onPlayerDied?: () => void;
    },
  ) {
    this.scene = scene;
    this.player = player;
    this.input = input;
    this.bridge = bridge;
    this.onPlayerDied = options?.onPlayerDied;

    this.playerStats = new PlayerStatsSystem(options?.initialSkills);
    const attrs = this.playerStats.getAttributes();
    this.playerHealth = new HealthSystem({
      maxHp: this.playerStats.getEffectiveMaxHp(),
      invulnerabilityDurationMs: 900,
    });
    this.weaponSystem = new WeaponSystem(
      attrs.reloadDurationMultiplier,
      options?.initialLoadout,
      options?.initialWeaponUpgrades,
    );
    this.player.setMoveSpeed(this.playerStats.getEffectiveMoveSpeed(PLAYER_MOVE_SPEED));
    this.damageSystem = new DamageSystem();
    this.vfxSystem = new CombatVfxSystem(scene, Boolean(settings?.reducedMotion));
    this.audioSystem = new CombatAudioSystem();
    if (settings) {
      this.audioSystem.applySettings(settings);
    }

    this.projectileSystem = new ProjectileSystem(scene);
    this.enemyAISystem = new EnemyAISystem(
      scene,
      this.projectileSystem,
      this.vfxSystem,
      this.audioSystem,
      {
        spawnInitialUnits: options?.spawnInitialEnemies,
        obstacles: options?.obstacles,
        onEnemyDefeated: options?.onEnemyDefeated,
      },
    );
    this.bossSystem = new BossSystem(
      scene,
      this.projectileSystem,
      this.vfxSystem,
      this.audioSystem,
      bridge,
      {
        onPlayerAreaDamage: (dmg, nowMs) => this.damagePlayer(dmg, nowMs),
        onBossDefeated: options?.onBossDefeated,
      },
    );

    this.player.setWeaponColor(this.weaponSystem.getActiveConfig().projectileColor);

    // Wire physics collisions & overlaps cleanly
    this.colliders.push(
      scene.physics.add.collider(this.enemyAISystem.group, worldColliders),
      scene.physics.add.collider(this.player.container, this.enemyAISystem.group, (_p, enemyObj) => {
        const enemy = (enemyObj as Phaser.GameObjects.GameObject).getData('enemyRef') as
          | EnemyUnit
          | undefined;
        if (enemy) {
          this.damagePlayer(enemy.config.contactDamage, scene.time.now);
        }
      }),
      scene.physics.add.collider(this.projectileSystem.group, worldColliders, (projObj) => {
        const proj = (projObj as Phaser.GameObjects.GameObject).getData('projectileRef') as
          | PooledProjectile
          | undefined;
        if (proj && proj.active) {
          this.vfxSystem.spawnHitEffect(proj.sprite.x, proj.sprite.y, proj.color, 0.75);
          this.projectileSystem.recycle(proj);
        }
      }),
      scene.physics.add.overlap(
        this.projectileSystem.group,
        this.enemyAISystem.group,
        (projObj, enemyObj) => {
          const proj = (projObj as Phaser.GameObjects.GameObject).getData('projectileRef') as
            | PooledProjectile
            | undefined;
          const enemy = (enemyObj as Phaser.GameObjects.GameObject).getData('enemyRef') as
            | EnemyUnit
            | undefined;
          if (!proj || !proj.active || proj.owner !== 'player' || !enemy) {
            return;
          }

          const rolled = this.playerStats.rollOutgoingPlayerDamage(
            proj.damage,
            Math.random,
            proj.critMultiplier,
          );
          const finalDamage = this.damageSystem.calculateDamage(
            rolled.damage,
            enemy.config.id,
            proj.weaponId,
          );
          const kb = this.damageSystem.computeKnockback(
            proj.originX,
            proj.originY,
            enemy.container.x,
            enemy.container.y,
            proj.weaponId === 'energy_weapon' ||
              proj.weaponId === 'special_nova' ||
              proj.weaponId === 'shotgun_breacher'
              ? 140
              : 65,
          );

          this.vfxSystem.spawnHitEffect(
            proj.sprite.x,
            proj.sprite.y,
            rolled.isCritical ? 0xfbbf24 : proj.color,
            rolled.isCritical ? 1.55 : proj.weaponId === 'energy_weapon' ? 1.4 : 0.9,
          );
          this.vfxSystem.spawnDamagePopup(
            enemy.container.x,
            enemy.container.y - 16,
            finalDamage,
            rolled.isCritical,
          );
          this.audioSystem.trigger('hit_confirm');
          this.projectileSystem.recycle(proj);
          this.enemyAISystem.handleEnemyHit(enemy, finalDamage, kb.vx, kb.vy, this.scene.time.now);
          this.emitHudSnapshot(this.scene.time.now, true);
        },
      ),
      scene.physics.add.collider(this.bossSystem.group, worldColliders),
      scene.physics.add.collider(this.player.container, this.bossSystem.group, (_p, bossObj) => {
        const boss = (bossObj as Phaser.GameObjects.GameObject).getData('bossRef') as
          | BossEntity
          | undefined;
        if (boss) {
          this.damagePlayer(boss.spec.contactDamage, scene.time.now);
        }
      }),
      scene.physics.add.overlap(
        this.projectileSystem.group,
        this.bossSystem.group,
        (projObj, bossObj) => {
          const proj = (projObj as Phaser.GameObjects.GameObject).getData('projectileRef') as
            | PooledProjectile
            | undefined;
          const boss = (bossObj as Phaser.GameObjects.GameObject).getData('bossRef') as
            | BossEntity
            | undefined;
          if (!proj || !proj.active || proj.owner !== 'player' || !boss) {
            return;
          }

          const rolled = this.playerStats.rollOutgoingPlayerDamage(
            proj.damage,
            Math.random,
            proj.critMultiplier,
          );
          const armorAdjusted = this.damageSystem.calculateDamage(
            rolled.damage,
            boss.spec.id,
            proj.weaponId,
          );
          const hitResult = this.bossSystem.handleBossHit(boss, armorAdjusted, this.scene.time.now);
          this.projectileSystem.recycle(proj);
          if (hitResult.applied) {
            this.vfxSystem.spawnHitEffect(
              proj.sprite.x,
              proj.sprite.y,
              rolled.isCritical ? 0xfbbf24 : proj.color,
              rolled.isCritical ? 1.65 : 1.15,
            );
            this.vfxSystem.spawnDamagePopup(
              boss.container.x,
              boss.container.y - 34,
              hitResult.finalDamage,
              rolled.isCritical,
            );
            this.audioSystem.trigger('hit_confirm');
          }
          this.emitHudSnapshot(this.scene.time.now, true);
        },
      ),
      scene.physics.add.overlap(
        this.projectileSystem.group,
        this.player.container,
        (projObj) => {
          const proj = (projObj as Phaser.GameObjects.GameObject).getData('projectileRef') as
            | PooledProjectile
            | undefined;
          if (!proj || !proj.active || proj.owner !== 'enemy') {
            return;
          }

          const finalDamage = this.damageSystem.calculateDamage(proj.damage, 'player');
          this.vfxSystem.spawnHitEffect(proj.sprite.x, proj.sprite.y, proj.color, 0.95);
          this.projectileSystem.recycle(proj);
          this.damagePlayer(finalDamage, this.scene.time.now);
        },
      ),
    );

    this.emitHudSnapshot(0, true);
  }

  public applySettings(settings: GameSettings): void {
    this.audioSystem.applySettings(settings);
    this.vfxSystem.setReducedMotion(Boolean(settings.reducedMotion));
  }

  public applySkillLevels(skills: SkillLevelsMap): void {
    const prevMaxHp = this.playerHealth.getMaxHp();
    const attrs = this.playerStats.setSkillLevels(skills);
    this.playerHealth.setMaxHp(attrs.maxHealth, true);
    if (attrs.maxHealth > prevMaxHp) {
      this.audioSystem.trigger('player_heal');
    }
    this.player.setMoveSpeed(this.playerStats.getEffectiveMoveSpeed(PLAYER_MOVE_SPEED));
    this.weaponSystem.setReloadDurationMultiplier(attrs.reloadDurationMultiplier);
    this.emitHudSnapshot(this.scene.time.now, true);
  }

  public applyLoadout(loadout: (WeaponId | null)[], upgrades?: WeaponUpgradesMap): void {
    this.weaponSystem.setLoadout(loadout, upgrades);
    this.player.setWeaponColor(this.weaponSystem.getActiveConfig().projectileColor);
    this.emitHudSnapshot(this.scene.time.now, true);
  }

  public applyEnvironmentalDamage(amount: number, nowMs: number): void {
    if (this.playerHealth.isDead()) {
      return;
    }
    this.damagePlayer(amount, nowMs);
  }

  public spawnBoss(bossId: BossId, x: number, y: number): void {
    this.bossSystem.spawnBoss(bossId, x, y, this.scene.time.now);
    this.emitHudSnapshot(this.scene.time.now, true);
  }

  public update(nowMs: number, paused: boolean): void {
    const isDead = this.playerHealth.isDead();
    const blocked = paused || isDead;

    const pos = this.player.getPosition();
    this.enemyAISystem.update(nowMs, pos.x, pos.y, blocked);
    this.bossSystem.update(nowMs, pos.x, pos.y, blocked);

    if (blocked) {
      return;
    }

    // Aim player toward pointer in world coordinates
    const aimPoint = this.input.getAimWorldPoint();
    const aimAngle = this.player.setAimTarget(aimPoint.x, aimPoint.y);

    // Handle weapon slot switching (1 / 2 / 3)
    const switchSlot = this.input.consumeSlotSwitch();
    if (switchSlot && this.weaponSystem.switchSlot(switchSlot)) {
      const nextCfg = this.weaponSystem.getActiveConfig();
      this.player.setWeaponColor(nextCfg.projectileColor);
      this.audioSystem.trigger('weapon_switch', nextCfg.id);
      this.emitHudSnapshot(nowMs, true);
    }

    // Handle reload (R)
    if (this.input.consumeReloadPressed()) {
      if (this.weaponSystem.startReload(nowMs)) {
        this.audioSystem.trigger('weapon_reload', this.weaponSystem.getActiveWeaponId());
        this.emitHudSnapshot(nowMs, true);
      }
    }

    // Update active reload timer
    if (this.weaponSystem.update(nowMs)) {
      this.emitHudSnapshot(nowMs, true);
    }

    // Handle firing
    const activeWeapon = this.weaponSystem.getActiveConfig();
    if (this.input.isFiringRequested(activeWeapon.automatic)) {
      const fireResult = this.weaponSystem.tryFire(nowMs);
      if (fireResult.fired) {
        const cfg = fireResult.config;
        const muzzle = this.player.getMuzzleWorldPosition();
        const pellets = Math.max(1, cfg.pelletCount);

        for (let p = 0; p < pellets; p += 1) {
          const coneOffset =
            pellets > 1
              ? ((p / (pellets - 1)) - 0.5) * cfg.spreadRad * 1.6 +
                (Math.random() - 0.5) * (cfg.spreadRad * 0.35)
              : (Math.random() - 0.5) * cfg.spreadRad;
          const shotAngle = aimAngle + coneOffset;

          this.projectileSystem.spawn({
            owner: 'player',
            x: muzzle.x,
            y: muzzle.y,
            angleRad: shotAngle,
            speed: cfg.projectileSpeed,
            damage: cfg.damage,
            radius: cfg.projectileRadius,
            maxRangePx: cfg.projectileRangePx,
            color: cfg.projectileColor,
            trailColor: cfg.trailColor,
            weaponId: cfg.id,
            critMultiplier: cfg.critMultiplier,
          });
        }

        const isHeavyBlast =
          cfg.id === 'energy_weapon' || cfg.id === 'special_nova' || cfg.id === 'sniper_rail';
        this.vfxSystem.spawnMuzzleFlash(
          muzzle.x,
          muzzle.y,
          aimAngle,
          cfg.muzzleColor,
          isHeavyBlast ? 13 : 8,
        );
        this.vfxSystem.shakeCamera(Math.min(0.008, cfg.recoil * 0.00075), 65);
        this.audioSystem.trigger('weapon_fire', cfg.id);
        this.emitHudSnapshot(nowMs, true);
      } else if (fireResult.triggeredAutoReload) {
        this.audioSystem.trigger('weapon_reload', this.weaponSystem.getActiveWeaponId());
        this.emitHudSnapshot(nowMs, true);
      }
    }

    this.projectileSystem.update();
    this.emitHudSnapshot(nowMs, false);
  }

  public getHudSnapshot(nowMs: number): CombatHudSnapshot {
    const pos = this.player.getPosition();
    return {
      health: this.playerHealth.getSnapshot(nowMs),
      weapon: this.weaponSystem.getSnapshot(nowMs),
      enemies: this.enemyAISystem.getSummary(pos.x, pos.y),
      boss: this.bossSystem.getHudSnapshot(),
    };
  }

  public destroy(): void {
    for (const col of this.colliders) {
      col.destroy();
    }
    this.colliders.length = 0;
    this.vfxSystem.destroy();
    this.bossSystem.destroy();
    this.projectileSystem.destroy();
    this.enemyAISystem.destroy();
    this.audioSystem.clear();
  }

  private damagePlayer(amount: number, nowMs: number): void {
    const mitigated = this.playerStats.mitigateIncomingPlayerDamage(amount);
    const result = this.playerHealth.takeDamage(mitigated, nowMs);
    if (!result.applied) {
      return;
    }

    this.player.triggerDamageFeedback(nowMs);
    this.audioSystem.trigger('player_damage');
    this.vfxSystem.shakeCamera(0.007, 160);
    this.vfxSystem.flashScreen(0xf43f5e, 0.2, 140);
    this.emitHudSnapshot(nowMs, true);

    if (result.died && !this.deathEmitted) {
      this.deathEmitted = true;
      this.audioSystem.trigger('player_death');
      this.player.stop();
      this.input.resetKeys();
      this.projectileSystem.clearAll();
      const pos = this.player.getPosition();
      const summary = this.enemyAISystem.getSummary(pos.x, pos.y);
      this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_PLAYER_DIED, {
        districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
        enemiesDefeated: summary.defeatedCount,
      });
      this.onPlayerDied?.();
    }
  }

  private emitHudSnapshot(nowMs: number, force: boolean): void {
    if (!this.bridge) {
      return;
    }
    if (!force && nowMs - this.lastHudSyncMs < HUD_SYNC_INTERVAL_MS) {
      return;
    }
    this.lastHudSyncMs = nowMs;
    this.bridge.emit(BRIDGE_EVENT_NAMES.GAME_COMBAT_HUD_UPDATED, this.getHudSnapshot(nowMs));
  }
}
