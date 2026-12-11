import { describe, expect, it, vi } from 'vitest';
import { BRIDGE_EVENT_NAMES, DISTRICT_METADATA } from '@neon-veil/shared';
import { GameBridge } from '../src/bridge/GameBridge';
import { computeNormalizedMovementVector } from '../src/systems/movementMath';
import {
  FORGOTTEN_DISTRICT_MAP,
  clampToDistrictBounds,
  getDistrictColliders,
} from '../src/world/forgottenDistrictMap';

describe('Forgotten District movement and world geometry', () => {
  it('normalizes diagonal movement vectors so diagonal speed matches orthogonal speed', () => {
    const upRight = computeNormalizedMovementVector(true, false, false, true);
    expect(upRight.isMoving).toBe(true);
    expect(Math.hypot(upRight.x, upRight.y)).toBeCloseTo(1, 6);
    expect(upRight.x).toBeCloseTo(Math.SQRT1_2, 6);
    expect(upRight.y).toBeCloseTo(-Math.SQRT1_2, 6);

    const downLeft = computeNormalizedMovementVector(false, true, true, false);
    expect(Math.hypot(downLeft.x, downLeft.y)).toBeCloseTo(1, 6);

    const cancelled = computeNormalizedMovementVector(true, true, true, true);
    expect(cancelled).toEqual({ x: 0, y: 0, isMoving: false });
  });

  it('keeps player spawn clear of all building and obstacle colliders', () => {
    const { x, y } = FORGOTTEN_DISTRICT_MAP.playerSpawn;
    const halfBody = 14;
    const colliders = getDistrictColliders();

    expect(colliders.length).toBeGreaterThan(10);
    for (const box of colliders) {
      const overlapsX = x + halfBody > box.x && x - halfBody < box.x + box.width;
      const overlapsY = y + halfBody > box.y && y - halfBody < box.y + box.height;
      expect(overlapsX && overlapsY).toBe(false);
    }
  });

  it('clamps coordinates within Forgotten District world boundaries', () => {
    expect(clampToDistrictBounds(-50, -20, 16)).toEqual({ x: 16, y: 16 });
    expect(
      clampToDistrictBounds(
        FORGOTTEN_DISTRICT_MAP.worldWidth + 200,
        FORGOTTEN_DISTRICT_MAP.worldHeight + 200,
        16,
      ),
    ).toEqual({
      x: FORGOTTEN_DISTRICT_MAP.worldWidth - 16,
      y: FORGOTTEN_DISTRICT_MAP.worldHeight - 16,
    });
  });

  it('delivers district entry and pause events through GameBridge', () => {
    const bridge = new GameBridge();
    const onPause = vi.fn();
    const onDistrict = vi.fn();

    bridge.on(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, onPause);
    bridge.on(BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED, onDistrict);

    bridge.emit(BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED, {
      districtId: DISTRICT_METADATA.FORGOTTEN_DISTRICT.id,
      districtName: DISTRICT_METADATA.FORGOTTEN_DISTRICT.name,
      sectorLabel: DISTRICT_METADATA.FORGOTTEN_DISTRICT.sectorLabel,
    });
    bridge.emit(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, { paused: true, source: 'keyboard' });

    expect(onDistrict).toHaveBeenCalledWith(
      expect.objectContaining({ districtName: 'THE FORGOTTEN DISTRICT' }),
    );
    expect(onPause).toHaveBeenCalledWith({ paused: true, source: 'keyboard' });
  });
});
