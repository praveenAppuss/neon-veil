import { describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES } from '@neon-veil/shared';
import { GameBridge } from '../src/bridge/GameBridge';
import { interpolateRemotePosition } from '../src/entities/RemotePlayerAvatar';
import { CoopSyncController } from '../src/systems/CoopSyncController';

describe('Stage 15 Game Co-op Sync Controller', () => {
  it('interpolates remote player positions smoothly and enforces throttle bounds', () => {
    expect(interpolateRemotePosition(0, 100, 0.5)).toBe(50);
    expect(interpolateRemotePosition(100, 200, 1.5)).toBe(200);
    expect(interpolateRemotePosition(100, 200, -1)).toBe(100);

    const bridge = new GameBridge();
    const emitted: unknown[] = [];
    bridge.on(BRIDGE_EVENT_NAMES.GAME_COOP_LOCAL_PLAYER_MOVE, (payload) => {
      emitted.push(payload);
    });

    const controller = new CoopSyncController({} as never, bridge, 'user:1');
    controller.emitLocalPlayerState({
      nowMs: 100,
      x: 240,
      y: 800,
      vx: 120,
      vy: 0,
      angleRad: 0.2,
      isMoving: true,
      hp: 100,
      maxHp: 100,
    });
    expect(emitted).toHaveLength(1);

    // Within 60ms throttle window -> suppressed
    controller.emitLocalPlayerState({
      nowMs: 130,
      x: 260,
      y: 800,
      vx: 120,
      vy: 0,
      angleRad: 0.2,
      isMoving: true,
      hp: 100,
      maxHp: 100,
    });
    expect(emitted).toHaveLength(1);

    // After 60ms with position change -> emitted
    controller.emitLocalPlayerState({
      nowMs: 170,
      x: 270,
      y: 800,
      vx: 120,
      vy: 0,
      angleRad: 0.2,
      isMoving: true,
      hp: 100,
      maxHp: 100,
    });
    expect(emitted).toHaveLength(2);
    controller.destroy();
    vi.restoreAllMocks();
  });
});
