import { describe, expect, it } from 'vitest';
import {
  API_PATHS_MULTIPLAYER,
  MULTIPLAYER_MAX_CAPACITY,
  MULTIPLAYER_MIN_CAPACITY,
  computeReconnectBackoffMs,
  isValidMultiplayerClientEvent,
  isValidMultiplayerServerEvent,
  isValidRoomCapacity,
  sanitizeRoomName,
} from '../src';

describe('Stage 12 Shared Multiplayer Contracts', () => {
  it('validates room capacities, sanitized room names, and exponential reconnect backoff', () => {
    expect(API_PATHS_MULTIPLAYER.ws).toBe('/multiplayer/ws');
    expect(isValidRoomCapacity(MULTIPLAYER_MIN_CAPACITY)).toBe(true);
    expect(isValidRoomCapacity(MULTIPLAYER_MAX_CAPACITY)).toBe(true);
    expect(isValidRoomCapacity(1)).toBe(false);
    expect(isValidRoomCapacity(5)).toBe(false);
    expect(isValidRoomCapacity(2.5)).toBe(false);

    expect(sanitizeRoomName('   Neon   Raid   Alpha   ')).toBe('Neon Raid Alpha');
    expect(computeReconnectBackoffMs(0)).toBe(1000);
    expect(computeReconnectBackoffMs(1)).toBe(2000);
    expect(computeReconnectBackoffMs(4)).toBe(16000);
    expect(computeReconnectBackoffMs(10)).toBe(16000);
  });

  it('validates client and server WebSocket event envelopes strictly', () => {
    expect(
      isValidMultiplayerClientEvent({
        type: 'create_room',
        payload: {
          name: 'Sector Zero Squad',
          environmentId: 'neon_city',
          missionId: 'mission-01-signal-breach',
          capacity: 4,
        },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerClientEvent({
        type: 'create_room',
        payload: {
          name: 'Invalid Capacity Room',
          environmentId: 'neon_city',
          missionId: 'mission-01-signal-breach',
          capacity: 8,
        },
      }),
    ).toBe(false);

    expect(
      isValidMultiplayerClientEvent({
        type: 'set_ready',
        payload: { roomId: 'room-123', isReady: true },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerClientEvent({
        type: 'unknown_event',
        payload: {},
      }),
    ).toBe(false);

    expect(
      isValidMultiplayerServerEvent({
        type: 'rooms_list',
        payload: { rooms: [] },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerServerEvent({
        type: 'error',
        payload: null,
      }),
    ).toBe(false);

    // Stage 15 real-time co-op event validation
    expect(
      isValidMultiplayerClientEvent({
        type: 'player_sync',
        payload: {
          roomId: 'room-1',
          x: 240,
          y: 800,
          vx: 120,
          vy: 0,
          angleRad: 0.4,
          animState: 'moving',
          hp: 100,
          maxHp: 100,
        },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerClientEvent({
        type: 'coop_attack',
        payload: {
          roomId: 'room-1',
          targetId: 'enemy-1',
          weaponId: 'pistol',
          rawDamage: 24,
        },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerClientEvent({
        type: 'coop_attack',
        payload: {
          roomId: 'room-1',
          targetId: 'enemy-1',
          weaponId: 'pistol',
          rawDamage: 99999,
        },
      }),
    ).toBe(false);

    expect(
      isValidMultiplayerClientEvent({
        type: 'team_chat',
        payload: {
          roomId: 'room-1',
          text: 'Cover the north relay!',
        },
      }),
    ).toBe(true);

    expect(
      isValidMultiplayerClientEvent({
        type: 'team_chat',
        payload: {
          roomId: 'room-1',
          text: 'x'.repeat(241),
        },
      }),
    ).toBe(false);
  });
});
