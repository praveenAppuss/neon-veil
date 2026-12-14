import type Phaser from 'phaser';
import {
  BRIDGE_EVENT_NAMES,
  MULTIPLAYER_PLAYER_SYNC_THROTTLE_MS,
  type CoopPlayerCombatState,
} from '@neon-veil/shared';
import type { GameBridge } from '../bridge/GameBridge';
import { RemotePlayerAvatar } from '../entities/RemotePlayerAvatar';

/**
 * Coordinates Phaser remote teammate avatars and throttled local player sync events
 * across the typed React<->Phaser GameBridge when deployed in co-op sessions.
 */
export class CoopSyncController {
  private readonly scene: Phaser.Scene;
  private readonly bridge?: GameBridge;
  private readonly localPlayerId?: string;
  private readonly remoteAvatars = new Map<string, RemotePlayerAvatar>();
  private lastEmitMs = -Infinity;
  private lastX = Number.NaN;
  private lastY = Number.NaN;
  private lastAngle = Number.NaN;
  private lastHp = -1;

  constructor(scene: Phaser.Scene, bridge?: GameBridge, localPlayerId?: string) {
    this.scene = scene;
    this.bridge = bridge;
    this.localPlayerId = localPlayerId;
  }

  public shouldEmitLocalSync(
    nowMs: number,
    x: number,
    y: number,
    angleRad: number,
    hp: number,
  ): boolean {
    if (nowMs - this.lastEmitMs < MULTIPLAYER_PLAYER_SYNC_THROTTLE_MS) {
      return false;
    }
    const changed =
      Math.abs(x - this.lastX) >= 1.5 ||
      Math.abs(y - this.lastY) >= 1.5 ||
      Math.abs(angleRad - this.lastAngle) >= 0.03 ||
      hp !== this.lastHp;
    if (!changed && Number.isFinite(this.lastX)) {
      return false;
    }
    this.lastEmitMs = nowMs;
    this.lastX = x;
    this.lastY = y;
    this.lastAngle = angleRad;
    this.lastHp = hp;
    return true;
  }

  public emitLocalPlayerState(params: {
    nowMs: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    angleRad: number;
    isMoving: boolean;
    hp: number;
    maxHp: number;
  }): void {
    if (!this.bridge) {
      return;
    }
    if (
      !this.shouldEmitLocalSync(
        params.nowMs,
        params.x,
        params.y,
        params.angleRad,
        params.hp,
      )
    ) {
      return;
    }
    this.bridge.emit(BRIDGE_EVENT_NAMES.GAME_COOP_LOCAL_PLAYER_MOVE, {
      x: params.x,
      y: params.y,
      vx: params.vx,
      vy: params.vy,
      angleRad: params.angleRad,
      animState: params.isMoving ? 'moving' : 'idle',
      hp: params.hp,
      maxHp: params.maxHp,
    });
  }

  public syncRemotePlayers(players: readonly CoopPlayerCombatState[]): void {
    const activeIds = new Set<string>();
    let colorIdx = 0;

    for (const p of players) {
      if (this.localPlayerId && p.playerId === this.localPlayerId) {
        continue;
      }
      activeIds.add(p.playerId);
      const existing = this.remoteAvatars.get(p.playerId);
      if (existing) {
        existing.syncState(p);
      } else {
        this.remoteAvatars.set(p.playerId, new RemotePlayerAvatar(this.scene, p, colorIdx));
      }
      colorIdx += 1;
    }

    for (const [playerId, avatar] of this.remoteAvatars.entries()) {
      if (!activeIds.has(playerId)) {
        avatar.destroy();
        this.remoteAvatars.delete(playerId);
      }
    }
  }

  public update(deltaMs: number): void {
    for (const avatar of this.remoteAvatars.values()) {
      avatar.update(deltaMs);
    }
  }

  public getRemoteCount(): number {
    return this.remoteAvatars.size;
  }

  public destroy(): void {
    for (const avatar of this.remoteAvatars.values()) {
      avatar.destroy();
    }
    this.remoteAvatars.clear();
  }
}
