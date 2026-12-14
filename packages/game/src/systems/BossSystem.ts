import Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  getBossSpec,
  type BossHudSnapshot,
  type BossId,
} from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { BossEntity } from '../entities/BossEntity';
import { BossStateTracker, computeRadialPatternAngles, selectBossAbility } from './bossLogic';
import type { CombatAudioSystem } from './CombatAudioSystem';
import type { CombatVfxSystem } from './CombatVfxSystem';
import type { ProjectileSystem } from './ProjectileSystem';

interface PendingAreaTelegraph {
  id: string;
  x: number;
  y: number;
  radius: number;
  damage: number;
  detonateAtMs: number;
  ring: Phaser.GameObjects.Arc;
  fill: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
}

interface PendingDashTelegraph {
  targetX: number;
  targetY: number;
  executeAtMs: number;
  line: Phaser.GameObjects.Line;
}

/**
 * Multi-phase boss battle controller supporting boss spawning, phase transitions,
 * telegraphed area/shockwave/dash attacks, defensive shields with vulnerability windows,
 * HUD bridge synchronization, and clean resource disposal.
 */
export class BossSystem {
  public readonly group: Phaser.Physics.Arcade.Group;
  private readonly scene: Phaser.Scene;
  private readonly projectiles: ProjectileSystem;
  private readonly vfx: CombatVfxSystem;
  private readonly audio: CombatAudioSystem;
  private readonly bridge?: GameBridge;
  private readonly onPlayerAreaDamage: (damage: number, nowMs: number) => void;
  private readonly onBossDefeated?: (bossId: BossId, xpBonus: number) => void;

  private activeBoss: BossEntity | null = null;
  private tracker: BossStateTracker | null = null;
  private cycleStep = 0;
  private nextActionAtMs = 0;
  private shieldEndsAtMs = 0;
  private vulnerableEndsAtMs = 0;
  private shieldCooldownUntilMs = 0;
  private activeTelegraphLabel: string | null = null;
  private dashVelUntilMs = 0;
  private lastHudEmitMs = -Infinity;

  private readonly pendingAreas: PendingAreaTelegraph[] = [];
  private pendingDash: PendingDashTelegraph | null = null;

  constructor(
    scene: Phaser.Scene,
    projectiles: ProjectileSystem,
    vfx: CombatVfxSystem,
    audio: CombatAudioSystem,
    bridge: GameBridge | undefined,
    callbacks: {
      onPlayerAreaDamage: (damage: number, nowMs: number) => void;
      onBossDefeated?: (bossId: BossId, xpBonus: number) => void;
    },
  ) {
    this.scene = scene;
    this.projectiles = projectiles;
    this.vfx = vfx;
    this.audio = audio;
    this.bridge = bridge;
    this.onPlayerAreaDamage = callbacks.onPlayerAreaDamage;
    this.onBossDefeated = callbacks.onBossDefeated;
    this.group = scene.physics.add.group({ runChildUpdate: false });
  }

  public spawnBoss(bossId: BossId, x: number, y: number, nowMs = this.scene.time.now): BossEntity {
    this.clearBossEntities();
    const boss = new BossEntity(this.scene, bossId, x, y);
    this.activeBoss = boss;
    this.tracker = new BossStateTracker(bossId);
    this.group.add(boss.container);

    this.cycleStep = 0;
    this.nextActionAtMs = nowMs + 1200;
    this.shieldEndsAtMs = 0;
    this.vulnerableEndsAtMs = 0;
    this.shieldCooldownUntilMs = nowMs + 4500;
    this.activeTelegraphLabel = null;
    this.dashVelUntilMs = 0;

    this.vfx.spawnExplosion(x, y, boss.spec.accentColor, 1.45);
    this.vfx.flashScreen(boss.spec.accentColor, 0.22, 240);
    this.audio.trigger('boss_intro');
    this.emitHudSnapshot(nowMs, true);
    return boss;
  }

  public getActiveBoss(): BossEntity | null {
    return this.activeBoss;
  }

  public getHudSnapshot(): BossHudSnapshot | null {
    if (!this.activeBoss || !this.tracker) {
      return null;
    }
    const spec = this.activeBoss.spec;
    const phase = this.tracker.getPhase();
    const phaseMeta = spec.phases[phase - 1];
    const shieldState = this.tracker.getShieldState();
    return {
      bossId: spec.id,
      name: spec.name,
      codename: spec.codename,
      hp: this.tracker.getHp(),
      maxHp: this.tracker.maxHp,
      hpPercent: this.tracker.getHpPercent(),
      phase,
      phaseLabel: phaseMeta.label,
      shieldActive: shieldState.shieldActive,
      vulnerable: shieldState.vulnerable,
      activeTelegraph: this.activeTelegraphLabel,
      defeated: this.tracker.isDefeated(),
    };
  }

  public handleBossHit(
    boss: BossEntity,
    rawDamage: number,
    nowMs: number,
  ): { applied: boolean; finalDamage: number; defeated: boolean } {
    if (!this.activeBoss || boss !== this.activeBoss || !this.tracker || this.tracker.isDefeated()) {
      return { applied: false, finalDamage: 0, defeated: false };
    }

    const outcome = this.tracker.applyDamage(rawDamage);
    if (!outcome.applied) {
      return { applied: false, finalDamage: 0, defeated: false };
    }

    boss.triggerDamageFlash(nowMs);
    this.audio.trigger(this.tracker.getShieldState().shieldActive ? 'boss_shield' : 'enemy_damage');

    if (outcome.phaseChanged && !outcome.defeated) {
      const bx = boss.container.x;
      const by = boss.container.y;
      this.audio.trigger('boss_phase');
      this.vfx.spawnExplosion(bx, by, boss.spec.secondaryColor, 1.5);
      this.vfx.flashScreen(boss.spec.secondaryColor, 0.24, 240);
      this.vfx.shakeCamera(0.008, 180);
      this.activeTelegraphLabel = `PHASE ${outcome.newPhase}: ${boss.spec.phases[outcome.newPhase - 1].label}`;
      this.nextActionAtMs = Math.max(this.nextActionAtMs, nowMs + 900);
    }

    if (outcome.defeated) {
      const bx = boss.container.x;
      const by = boss.container.y;
      const spec = boss.spec;
      this.clearTelegraphs();
      this.audio.trigger('boss_defeat');
      this.vfx.spawnExplosion(bx, by, spec.accentColor, 2.2);
      this.vfx.spawnExplosion(bx + 24, by - 16, spec.secondaryColor, 1.6);
      this.vfx.flashScreen(0x22d3ee, 0.3, 300);
      this.vfx.shakeCamera(0.01, 260);
      this.emitHudSnapshot(nowMs, true);

      this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_BOSS_DEFEATED, {
        bossId: spec.id,
        bossName: spec.name,
        xpBonus: spec.xpBonus,
        creditsBonus: spec.creditsBonus,
      });

      this.clearBossEntityVisuals();
      this.onBossDefeated?.(spec.id, spec.xpBonus);
      return { applied: true, finalDamage: outcome.finalDamage, defeated: true };
    }

    this.emitHudSnapshot(nowMs, true);
    return { applied: true, finalDamage: outcome.finalDamage, defeated: false };
  }

  public update(nowMs: number, playerX: number, playerY: number, pausedOrDead: boolean): void {
    if (!this.activeBoss || !this.tracker || this.tracker.isDefeated()) {
      return;
    }

    if (pausedOrDead) {
      this.activeBoss.stop();
      return;
    }

    const boss = this.activeBoss;
    const bx = boss.container.x;
    const by = boss.container.y;

    // Update shield -> vulnerable cycle
    const shieldWasActive = this.tracker.getShieldState().shieldActive;
    const shieldActive = nowMs < this.shieldEndsAtMs;
    if (shieldWasActive && !shieldActive) {
      // Defensive shield drops -> brief Overheat Vulnerability Window!
      this.vulnerableEndsAtMs = nowMs + 2600;
      this.activeTelegraphLabel = 'OVERHEAT // VULNERABLE';
    }
    const vulnerable = !shieldActive && nowMs < this.vulnerableEndsAtMs;
    this.tracker.setShieldState(shieldActive, vulnerable);
    boss.updateVisuals(nowMs, shieldActive, vulnerable);

    // Resolve pending area telegraphs
    for (let i = this.pendingAreas.length - 1; i >= 0; i -= 1) {
      const area = this.pendingAreas[i];
      const remaining = Math.max(0, area.detonateAtMs - nowMs);
      const progress = 1 - Math.min(1, remaining / 1050);
      area.fill.setScale(Math.max(0.15, progress));

      if (nowMs >= area.detonateAtMs) {
        this.vfx.spawnExplosion(area.x, area.y, boss.spec.accentColor, 1.35);
        this.vfx.shakeCamera(0.006, 130);
        this.audio.trigger('explosion');
        const dist = Phaser.Math.Distance.Between(playerX, playerY, area.x, area.y);
        if (dist <= area.radius) {
          this.onPlayerAreaDamage(area.damage, nowMs);
        }
        area.ring.destroy();
        area.fill.destroy();
        area.label.destroy();
        this.pendingAreas.splice(i, 1);
        if (this.pendingAreas.length === 0 && !vulnerable) {
          this.activeTelegraphLabel = null;
        }
      }
    }

    // Resolve pending Phantom Zero dash strike
    if (this.pendingDash && nowMs >= this.pendingDash.executeAtMs) {
      const dash = this.pendingDash;
      dash.line.destroy();
      this.pendingDash = null;
      const angle = Math.atan2(dash.targetY - by, dash.targetX - bx);
      const dashSpeed = boss.spec.moveSpeed * 3.1;
      boss.body.setVelocity(Math.cos(angle) * dashSpeed, Math.sin(angle) * dashSpeed);
      this.dashVelUntilMs = nowMs + 420;
      this.audio.trigger('boss_attack');
      this.vfx.spawnMuzzleFlash(bx, by, angle, boss.spec.secondaryColor, 14);
    }

    // Movement behavior between dashes
    const angleToPlayer = Math.atan2(playerY - by, playerX - bx);
    boss.setFacingAngle(angleToPlayer);
    if (nowMs >= this.dashVelUntilMs) {
      const dist = Phaser.Math.Distance.Between(bx, by, playerX, playerY);
      const phaseSpeedFactor = this.tracker.getPhase() === 3 ? 1.25 : this.tracker.getPhase() === 2 ? 1.1 : 1;
      const preferredDist = boss.spec.id === 'the_warden' ? 165 : 220;
      if (dist > preferredDist + 40) {
        boss.body.setVelocity(
          Math.cos(angleToPlayer) * boss.spec.moveSpeed * phaseSpeedFactor,
          Math.sin(angleToPlayer) * boss.spec.moveSpeed * phaseSpeedFactor,
        );
      } else if (dist < preferredDist - 40) {
        boss.body.setVelocity(
          -Math.cos(angleToPlayer) * boss.spec.moveSpeed * 0.7,
          -Math.sin(angleToPlayer) * boss.spec.moveSpeed * 0.7,
        );
      } else {
        // Orbit strafe slightly so fights stay kinetic
        const strafeAngle = angleToPlayer + Math.PI / 2;
        boss.body.setVelocity(
          Math.cos(strafeAngle) * boss.spec.moveSpeed * 0.65,
          Math.sin(strafeAngle) * boss.spec.moveSpeed * 0.65,
        );
      }
    }

    // Trigger next ability cleanly on cooldown
    if (nowMs >= this.nextActionAtMs) {
      this.executeNextAbility(nowMs, playerX, playerY, angleToPlayer);
    }

    this.emitHudSnapshot(nowMs, false);
  }

  public destroy(): void {
    this.clearBossEntities();
  }

  private executeNextAbility(
    nowMs: number,
    playerX: number,
    playerY: number,
    angleToPlayer: number,
  ): void {
    if (!this.activeBoss || !this.tracker) {
      return;
    }
    const boss = this.activeBoss;
    const phase = this.tracker.getPhase();
    const canUseShield = nowMs >= this.shieldCooldownUntilMs;
    const ability = selectBossAbility(boss.spec.id, phase, this.cycleStep, canUseShield);
    this.cycleStep += 1;

    const phaseCooldownMs = phase === 3 ? 1350 : phase === 2 ? 1650 : 2000;
    this.nextActionAtMs = nowMs + phaseCooldownMs;

    const bx = boss.container.x;
    const by = boss.container.y;

    switch (ability) {
      case 'defensive_shield': {
        const duration = boss.spec.id === 'the_warden' ? 3000 : 2400;
        this.shieldEndsAtMs = nowMs + duration;
        this.shieldCooldownUntilMs = nowMs + 8500;
        this.activeTelegraphLabel = 'DEFENSIVE SHIELD ACTIVE';
        this.audio.trigger('boss_shield');
        this.vfx.spawnHitEffect(bx, by, 0x38bdf8, 1.8);
        this.emitHudSnapshot(nowMs, true);
        break;
      }

      case 'ground_shockwave': {
        this.activeTelegraphLabel = 'GROUND SHOCKWAVE IMMINENT';
        this.spawnAreaTelegraph(bx, by, 210, 30, nowMs + 1050, 'SHOCKWAVE');
        this.audio.trigger('alarm_warning');
        this.emitHudSnapshot(nowMs, true);
        break;
      }

      case 'area_bombardment': {
        this.activeTelegraphLabel =
          boss.spec.id === 'the_warden' ? 'ORBITAL PLASMA BARRAGE' : 'SINGULARITY VORTEX';
        const offsets = [
          { dx: 0, dy: 0 },
          { dx: -115, dy: -75 },
          { dx: 115, dy: 75 },
        ];
        for (const off of offsets) {
          this.spawnAreaTelegraph(
            playerX + off.dx,
            playerY + off.dy,
            105,
            28,
            nowMs + 1150,
            'IMPACT',
          );
        }
        this.audio.trigger('alarm_warning');
        this.emitHudSnapshot(nowMs, true);
        break;
      }

      case 'phase_dash': {
        this.activeTelegraphLabel = 'PHASE DASH INCOMING';
        this.pendingDash?.line.destroy();
        const line = this.scene.add
          .line(0, 0, bx, by, playerX, playerY, 0x22d3ee, 0.85)
          .setOrigin(0, 0)
          .setLineWidth(3)
          .setDepth(20);
        this.pendingDash = {
          targetX: playerX,
          targetY: playerY,
          executeAtMs: nowMs + 680,
          line,
        };
        this.audio.trigger('alarm_warning');
        this.emitHudSnapshot(nowMs, true);
        break;
      }

      case 'energy_barrage':
      default: {
        const count =
          boss.spec.id === 'the_warden'
            ? phase >= 2
              ? 5
              : 3
            : phase === 3
              ? 6
              : phase === 2
                ? 4
                : 2;
        const totalArc = phase === 3 && boss.spec.id === 'phantom_zero' ? 1.45 : 0.72;
        const angles = computeRadialPatternAngles(angleToPlayer, count, totalArc);
        const speed = boss.spec.id === 'phantom_zero' ? 540 : 420;
        const damage = phase === 3 ? 22 : 18;
        const muzzleX = bx + Math.cos(angleToPlayer) * 34;
        const muzzleY = by + Math.sin(angleToPlayer) * 34;

        this.vfx.spawnMuzzleFlash(muzzleX, muzzleY, angleToPlayer, boss.spec.accentColor, 13);
        this.audio.trigger('boss_attack');

        for (const a of angles) {
          this.projectiles.spawn({
            owner: 'enemy',
            x: bx + Math.cos(a) * 34,
            y: by + Math.sin(a) * 34,
            angleRad: a,
            speed,
            damage,
            radius: 6.5,
            maxRangePx: 760,
            color: boss.spec.accentColor,
            trailColor: boss.spec.secondaryColor,
          });
        }
        break;
      }
    }
  }

  private spawnAreaTelegraph(
    x: number,
    y: number,
    radius: number,
    damage: number,
    detonateAtMs: number,
    tag: string,
  ): void {
    const color = this.activeBoss?.spec.accentColor ?? 0xf43f5e;
    const ring = this.scene.add
      .circle(x, y, radius, color, 0.08)
      .setStrokeStyle(2.5, color, 0.9)
      .setDepth(14);
    const fill = this.scene.add
      .circle(x, y, radius, color, 0.24)
      .setScale(0.15)
      .setDepth(13);
    const label = this.scene.add
      .text(x, y - radius - 10, `! ${tag} !`, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#FDA4AF',
        backgroundColor: '#05070C',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.pendingAreas.push({
      id: `telegraph-${Date.now()}-${Math.random()}`,
      x,
      y,
      radius,
      damage,
      detonateAtMs,
      ring,
      fill,
      label,
    });
  }

  private emitHudSnapshot(nowMs: number, force: boolean): void {
    if (!this.bridge) {
      return;
    }
    if (!force && nowMs - this.lastHudEmitMs < 110) {
      return;
    }
    this.lastHudEmitMs = nowMs;
    this.bridge.emit(BRIDGE_EVENT_NAMES.GAME_BOSS_UPDATED, this.getHudSnapshot());
  }

  private clearTelegraphs(): void {
    for (const area of this.pendingAreas) {
      area.ring.destroy();
      area.fill.destroy();
      area.label.destroy();
    }
    this.pendingAreas.length = 0;
    if (this.pendingDash) {
      this.pendingDash.line.destroy();
      this.pendingDash = null;
    }
  }

  private clearBossEntityVisuals(): void {
    if (this.activeBoss) {
      this.group.remove(this.activeBoss.container, false, false);
      this.activeBoss.destroy();
      this.activeBoss = null;
    }
  }

  private clearBossEntities(): void {
    this.clearTelegraphs();
    this.clearBossEntityVisuals();
    this.tracker = null;
    this.group.clear(false, false);
  }
}

export function getBossXpBonus(bossId: BossId): number {
  return getBossSpec(bossId).xpBonus;
}
