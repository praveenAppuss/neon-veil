import type { EnvironmentId } from '../constants/environments';
import {
  isValidMultiplayerClientEventType,
  isValidMultiplayerServerEventType,
  isValidRoomCapacity,
  type MultiplayerSessionState,
  type PlayerPresenceStatus,
  type RoomStatus,
} from '../constants/multiplayer';

export interface MultiplayerPlayerIdentity {
  playerId: string;
  displayName: string;
  isAuthenticated: boolean;
  isReady: boolean;
  isHost: boolean;
  joinedAt: string;
  level: number;
}

export interface MultiplayerRoomInfo {
  roomId: string;
  name: string;
  environmentId: EnvironmentId;
  missionId: string;
  hostPlayerId: string;
  capacity: number;
  playerCount: number;
  status: RoomStatus;
  sessionState: MultiplayerSessionState;
  players: MultiplayerPlayerIdentity[];
  createdAt: string;
}

export interface CreateMultiplayerRoomRequest {
  name: string;
  environmentId: EnvironmentId;
  missionId: string;
  capacity: number;
}

export interface MultiplayerMatchmakingRequest {
  preferredEnvironmentId?: EnvironmentId;
  preferredMissionId?: string;
  preferredCapacity?: number;
}

export interface MultiplayerPresenceEntry {
  playerId: string;
  displayName: string;
  status: PlayerPresenceStatus;
  roomId: string | null;
}

export interface MultiplayerPresenceSnapshot {
  onlinePlayers: number;
  activeRooms: number;
  players: MultiplayerPresenceEntry[];
}

export interface MultiplayerErrorPayload {
  code: string;
  message: string;
}

export interface MultiplayerStatusResponse {
  status: 'online' | 'degraded';
  transport: 'websocket';
  websocketPath: string;
  onlinePlayers: number;
  activeRooms: number;
  minCapacity: number;
  maxCapacity: number;
}

export interface MultiplayerRoomsListResponse {
  rooms: MultiplayerRoomInfo[];
  presence: MultiplayerPresenceSnapshot;
}

export type MultiplayerClientEvent =
  | { type: 'ping'; timestamp: number }
  | { type: 'list_rooms' }
  | { type: 'create_room'; payload: CreateMultiplayerRoomRequest }
  | { type: 'join_room'; payload: { roomId: string } }
  | { type: 'leave_room'; payload: { roomId: string } }
  | { type: 'quick_match'; payload?: MultiplayerMatchmakingRequest }
  | { type: 'set_ready'; payload: { roomId: string; isReady: boolean } }
  | { type: 'start_session'; payload: { roomId: string } };

export type MultiplayerServerEvent =
  | {
      type: 'connected';
      payload: {
        player: MultiplayerPlayerIdentity;
        presence: MultiplayerPresenceSnapshot;
        rooms: MultiplayerRoomInfo[];
      };
    }
  | { type: 'pong'; payload: { serverTimestamp: number; clientTimestamp?: number } }
  | { type: 'presence_updated'; payload: MultiplayerPresenceSnapshot }
  | { type: 'rooms_list'; payload: { rooms: MultiplayerRoomInfo[] } }
  | { type: 'room_joined'; payload: { room: MultiplayerRoomInfo } }
  | { type: 'room_updated'; payload: { room: MultiplayerRoomInfo } }
  | { type: 'room_left'; payload: { roomId: string; reason?: string } }
  | { type: 'player_joined'; payload: { roomId: string; player: MultiplayerPlayerIdentity } }
  | { type: 'player_left'; payload: { roomId: string; playerId: string } }
  | {
      type: 'session_started';
      payload: {
        room: MultiplayerRoomInfo;
        sessionId: string;
        startedAt: string;
      };
    }
  | { type: 'error'; payload: MultiplayerErrorPayload };

/**
 * Runtime type guard validating inbound/outbound multiplayer event envelopes.
 */
export function isValidMultiplayerClientEvent(raw: unknown): raw is MultiplayerClientEvent {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const candidate = raw as { type?: unknown; payload?: unknown };
  if (!isValidMultiplayerClientEventType(candidate.type)) {
    return false;
  }

  switch (candidate.type) {
    case 'ping':
      return typeof (raw as { timestamp?: unknown }).timestamp === 'number';
    case 'list_rooms':
      return true;
    case 'quick_match':
      return candidate.payload === undefined || typeof candidate.payload === 'object';
    case 'create_room': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as Partial<CreateMultiplayerRoomRequest>;
      return (
        typeof p.name === 'string' &&
        p.name.trim().length > 0 &&
        typeof p.environmentId === 'string' &&
        typeof p.missionId === 'string' &&
        isValidRoomCapacity(p.capacity)
      );
    }
    case 'join_room':
    case 'leave_room':
    case 'start_session': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as { roomId?: unknown };
      return typeof p.roomId === 'string' && p.roomId.trim().length > 0;
    }
    case 'set_ready': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as { roomId?: unknown; isReady?: unknown };
      return (
        typeof p.roomId === 'string' &&
        p.roomId.trim().length > 0 &&
        typeof p.isReady === 'boolean'
      );
    }
  }
}

export function isValidMultiplayerServerEvent(raw: unknown): raw is MultiplayerServerEvent {
  if (!raw || typeof raw !== 'object') {
    return false;
  }
  const candidate = raw as { type?: unknown; payload?: unknown };
  return (
    isValidMultiplayerServerEventType(candidate.type) &&
    candidate.payload !== undefined &&
    candidate.payload !== null &&
    typeof candidate.payload === 'object'
  );
}
