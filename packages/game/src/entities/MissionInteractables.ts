import Phaser from 'phaser';
import type { MissionConfig } from '../config/missions';
import type { CombatVfxSystem } from '../systems/CombatVfxSystem';

interface ReachZoneVisual {
  id: string;
  x: number;
  y: number;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  completed: boolean;
}

interface CollectibleVisual {
  id: string;
  x: number;
  y: number;
  diamond: Phaser.GameObjects.Rectangle;
  halo: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  collected: boolean;
}

interface ActivationNodeVisual {
  id: string;
  x: number;
  y: number;
  radius: number;
  pad: Phaser.GameObjects.Polygon;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  activated: boolean;
}

export interface InteractableCheckCallbacks {
  onCollectItem: (itemId: string) => void;
  onActivatePoint: (pointId: string) => void;
}

/**
 * Renders procedural mission waypoints, collectible Signal Cores, and
 * Relay Terminal activation nodes inside The Forgotten District.
 */
export class MissionInteractables {
  private readonly zones: ReachZoneVisual[] = [];
  private readonly collectibles: CollectibleVisual[] = [];
  private readonly nodes: ActivationNodeVisual[] = [];
  private readonly vfx: CombatVfxSystem;
  private animTimeMs = 0;

  constructor(scene: Phaser.Scene, mission: MissionConfig, vfx: CombatVfxSystem) {
    this.vfx = vfx;

    for (const zone of mission.reachZones) {
      const ring = scene.add
        .circle(zone.x, zone.y, zone.radius, 0x22d3ee, 0.06)
        .setStrokeStyle(2, 0x22d3ee, 0.75)
        .setDepth(6);
      const label = scene.add
        .text(zone.x, zone.y - zone.radius - 12, `WAYPOINT: ${zone.label}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#67E8F9',
          backgroundColor: '#05070C',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(16);

      this.zones.push({ id: zone.id, x: zone.x, y: zone.y, ring, label, completed: false });
    }

    for (const item of mission.collectibles) {
      const halo = scene.add
        .circle(item.x, item.y, 20, 0x22d3ee, 0.14)
        .setStrokeStyle(1.5, 0x22d3ee, 0.8)
        .setDepth(18)
        .setBlendMode(Phaser.BlendModes.ADD);
      const diamond = scene.add
        .rectangle(item.x, item.y, 14, 14, 0x38bdf8, 0.95)
        .setStrokeStyle(1.5, 0xffffff, 0.9)
        .setRotation(Math.PI / 4)
        .setDepth(19);
      const label = scene.add
        .text(item.x, item.y - 26, item.label, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#67E8F9',
        })
        .setOrigin(0.5)
        .setDepth(19);

      this.collectibles.push({
        id: item.id,
        x: item.x,
        y: item.y,
        diamond,
        halo,
        label,
        collected: false,
      });
    }

    for (const point of mission.activationPoints) {
      const ring = scene.add
        .circle(point.x, point.y, point.radius, 0xa855f7, 0.08)
        .setStrokeStyle(2, 0xa855f7, 0.75)
        .setDepth(7);
      const pad = scene.add
        .polygon(point.x, point.y, [0, -18, 18, 0, 0, 18, -18, 0], 0x1e1b4b, 0.95)
        .setStrokeStyle(2, 0xc084fc, 0.95)
        .setDepth(18);
      const label = scene.add
        .text(point.x, point.y - 32, `ACTIVATE: ${point.label}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#D8B4FE',
          backgroundColor: '#05070C',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(19);

      this.nodes.push({
        id: point.id,
        x: point.x,
        y: point.y,
        radius: point.radius,
        pad,
        ring,
        label,
        activated: false,
      });
    }
  }

  public markZonesReached(zoneIds: readonly string[]): void {
    for (const id of zoneIds) {
      const zone = this.zones.find((z) => z.id === id);
      if (zone && !zone.completed) {
        zone.completed = true;
        zone.ring.setStrokeStyle(2, 0x10b981, 0.65).setFillStyle(0x10b981, 0.08);
        zone.label.setColor('#6EE7B7').setText('WAYPOINT SECURED');
        this.vfx.spawnHitEffect(zone.x, zone.y, 0x10b981, 1.3);
      }
    }
  }

  public update(
    deltaMs: number,
    playerX: number,
    playerY: number,
    callbacks: InteractableCheckCallbacks,
  ): void {
    this.animTimeMs += deltaMs;
    const pulse = 1 + Math.sin(this.animTimeMs * 0.005) * 0.08;

    for (const item of this.collectibles) {
      if (item.collected) {
        continue;
      }
      item.diamond.setRotation(Math.PI / 4 + this.animTimeMs * 0.0022);
      item.halo.setScale(pulse);

      if (Math.hypot(playerX - item.x, playerY - item.y) <= 34) {
        item.collected = true;
        item.diamond.setVisible(false);
        item.halo.setVisible(false);
        item.label.setVisible(false);
        this.vfx.spawnHitEffect(item.x, item.y, 0x22d3ee, 1.25);
        callbacks.onCollectItem(item.id);
      }
    }

    for (const node of this.nodes) {
      if (node.activated) {
        continue;
      }
      node.ring.setScale(pulse);

      if (Math.hypot(playerX - node.x, playerY - node.y) <= node.radius) {
        node.activated = true;
        node.pad.setFillStyle(0x064e3b, 0.95).setStrokeStyle(2, 0x10b981, 1);
        node.ring.setStrokeStyle(2, 0x10b981, 0.85).setFillStyle(0x10b981, 0.14).setScale(1);
        node.label.setColor('#6EE7B7').setText('RELAY ONLINE');
        this.vfx.spawnExplosion(node.x, node.y, 0x10b981, 0.85);
        callbacks.onActivatePoint(node.id);
      }
    }
  }

  public destroy(): void {
    for (const z of this.zones) {
      z.ring.destroy();
      z.label.destroy();
    }
    for (const c of this.collectibles) {
      c.diamond.destroy();
      c.halo.destroy();
      c.label.destroy();
    }
    for (const n of this.nodes) {
      n.pad.destroy();
      n.ring.destroy();
      n.label.destroy();
    }
    this.zones.length = 0;
    this.collectibles.length = 0;
    this.nodes.length = 0;
  }
}
