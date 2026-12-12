import Phaser from 'phaser';
import { BRIDGE_EVENT_NAMES, type EnvironmentId } from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { audioManager } from './AudioManager';
import type { CombatVfxSystem } from './CombatVfxSystem';
import {
  renderEnvironmentWorld,
  type RenderedEnvironmentWorld,
} from '../world/EnvironmentRenderer';
import {
  getEnvironmentColliders,
  getEnvironmentMap,
  isPointInRect,
  type EnvironmentMapConfig,
} from '../world/environments';
import type { RectArea } from '../world/forgottenDistrictMap';

/**
 * Coordinates scalable multi-environment loading, procedural texture caching,
 * security bulkhead unlocking, environmental hazard ticks, and teardown.
 */
export class EnvironmentManager {
  private readonly scene: Phaser.Scene;
  private readonly bridge?: GameBridge;
  private readonly config: EnvironmentMapConfig;
  private readonly rendered: RenderedEnvironmentWorld;
  private vfx?: CombatVfxSystem;
  private animTimeMs = 0;

  constructor(scene: Phaser.Scene, environmentId?: EnvironmentId, bridge?: GameBridge) {
    this.scene = scene;
    this.bridge = bridge;
    this.config = getEnvironmentMap(environmentId);

    this.ensureEnvironmentTextureCache();
    this.rendered = renderEnvironmentWorld(scene, this.config);

    this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_ENVIRONMENT_EVENT, {
      kind: 'environment_loaded',
      label: this.config.name,
    });
  }

  public setVfxSystem(vfx: CombatVfxSystem): void {
    this.vfx = vfx;
  }

  public getConfig(): EnvironmentMapConfig {
    return this.config;
  }

  public getColliderGroup(): Phaser.Physics.Arcade.StaticGroup {
    return this.rendered.colliders;
  }

  public getStaticObstacles(): RectArea[] {
    return getEnvironmentColliders(this.config.id);
  }

  public update(
    deltaMs: number,
    nowMs: number,
    playerX: number,
    playerY: number,
    onHazardDamage: (damage: number, label: string) => void,
  ): void {
    this.animTimeMs += deltaMs;

    // Pulse environmental hazard fields and apply periodic hazard damage on contact
    const pulseAlpha = 0.14 + Math.abs(Math.sin(this.animTimeMs * 0.004)) * 0.16;
    for (const hazard of this.rendered.hazards) {
      hazard.zone.setFillStyle(hazard.spec.color, pulseAlpha);
      if (isPointInRect(playerX, playerY, hazard.spec)) {
        if (nowMs - hazard.lastTriggeredMs >= hazard.spec.tickIntervalMs) {
          hazard.lastTriggeredMs = nowMs;
          audioManager.playSfx('alarm_warning', { nowMs });
          onHazardDamage(hazard.spec.damagePerTick, hazard.spec.label);
          this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_ENVIRONMENT_EVENT, {
            kind: 'hazard_damage',
            label: hazard.spec.label,
            damageApplied: hazard.spec.damagePerTick,
          });
        }
      }
    }

    // Unlock security bulkhead doors smoothly when the player approaches with override access
    for (const door of this.rendered.doors) {
      if (door.opened) {
        continue;
      }
      const cx = door.spec.x + door.spec.width / 2;
      const cy = door.spec.y + door.spec.height / 2;
      if (Math.hypot(playerX - cx, playerY - cy) <= door.spec.unlockRadius) {
        door.opened = true;
        door.bar.setFillStyle(0x10b981, 0.12).setStrokeStyle(1.5, 0x10b981, 0.45);
        door.label.setColor('#6EE7B7').setText(`[OPEN] ${door.spec.label}`);
        const body = door.colliderBody.body as Phaser.Physics.Arcade.StaticBody | undefined;
        if (body) {
          body.enable = false;
        }
        door.colliderBody.destroy();
        audioManager.playSfx('door_open', { nowMs });
        this.vfx?.spawnHitEffect(cx, cy, 0x10b981, 1.35);
        this.bridge?.emit(BRIDGE_EVENT_NAMES.GAME_ENVIRONMENT_EVENT, {
          kind: 'door_unlocked',
          label: door.spec.label,
        });
      }
    }
  }

  public destroy(): void {
    for (const obj of this.rendered.createdObjects) {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    }
    this.rendered.colliders.clear(true, true);
    this.rendered.doors.length = 0;
    this.rendered.hazards.length = 0;
    this.rendered.createdObjects.length = 0;
  }

  private ensureEnvironmentTextureCache(): void {
    const cacheKey = `nv_env_cache_${this.config.id}`;
    const cache = (this.scene.registry.get('loadedEnvironments') as Record<string, boolean> | undefined) ?? {};
    if (!cache[cacheKey]) {
      cache[cacheKey] = true;
      this.scene.registry.set('loadedEnvironments', cache);
    }
  }
}
