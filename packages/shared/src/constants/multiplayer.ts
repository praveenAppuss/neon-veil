export const MULTIPLAYER_MIN_CAPACITY = 2;
export const MULTIPLAYER_MAX_CAPACITY = 4;
export const MULTIPLAYER_DEFAULT_CAPACITY = 4;

export const MULTIPLAYER_HEARTBEAT_INTERVAL_MS = 15000;
export const MULTIPLAYER_RECONNECT_BASE_MS = 1000;
export const MULTIPLAYER_RECONNECT_MAX_MS = 16000;
export const MULTIPLAYER_MAX_RECONNECT_ATTEMPTS = 5;
export const MULTIPLAYER_PLAYER_SYNC_THROTTLE_MS = 60;
export const MULTIPLAYER_CHAT_MAX_LENGTH = 240;
export const MULTIPLAYER_CHAT_MAX_HISTORY = 50;

export const MULTIPLAYER_ROOM_STATUSES = ['waiting', 'in_progress', 'closed'] as const;
export type RoomStatus = (typeof MULTIPLAYER_ROOM_STATUSES)[number];

export const MULTIPLAYER_CONNECTION_STATUSES = [
  'disconnected',
  'connecting',
  'connected',
  'reconnecting',
  'error',
] as const;
export type MultiplayerConnectionStatus = (typeof MULTIPLAYER_CONNECTION_STATUSES)[number];

export const MULTIPLAYER_SESSION_STATES = [
  'idle',
  'lobby',
  'countdown',
  'active',
  'ended',
] as const;
export type MultiplayerSessionState = (typeof MULTIPLAYER_SESSION_STATES)[number];

export const PLAYER_PRESENCE_STATUSES = [
  'online',
  'in_lobby',
  'in_match',
  'offline',
] as const;
export type PlayerPresenceStatus = (typeof PLAYER_PRESENCE_STATUSES)[number];

export const MULTIPLAYER_CLIENT_EVENT_TYPES = [
  'ping',
  'list_rooms',
  'create_room',
  'join_room',
  'leave_room',
  'quick_match',
  'set_ready',
  'start_session',
  'player_sync',
  'coop_attack',
  'coop_objective_action',
  'team_chat',
] as const;
export type MultiplayerClientEventType = (typeof MULTIPLAYER_CLIENT_EVENT_TYPES)[number];

export const MULTIPLAYER_SERVER_EVENT_TYPES = [
  'connected',
  'pong',
  'presence_updated',
  'rooms_list',
  'room_joined',
  'room_updated',
  'room_left',
  'player_joined',
  'player_left',
  'session_started',
  'coop_state_sync',
  'player_state_updated',
  'coop_enemy_updated',
  'coop_objective_updated',
  'coop_chat_message',
  'coop_mission_completed',
  'coop_mission_failed',
  'error',
] as const;
export type MultiplayerServerEventType = (typeof MULTIPLAYER_SERVER_EVENT_TYPES)[number];

export function isValidRoomCapacity(capacity: unknown): capacity is number {
  return (
    typeof capacity === 'number' &&
    Number.isInteger(capacity) &&
    capacity >= MULTIPLAYER_MIN_CAPACITY &&
    capacity <= MULTIPLAYER_MAX_CAPACITY
  );
}

export function sanitizeRoomName(name: string): string {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  return trimmed.slice(0, 40);
}

export function computeReconnectBackoffMs(attempt: number): number {
  const normalized = Math.max(0, Math.floor(attempt));
  const rawDelay = MULTIPLAYER_RECONNECT_BASE_MS * Math.pow(2, normalized);
  return Math.min(MULTIPLAYER_RECONNECT_MAX_MS, rawDelay);
}

export function isValidMultiplayerClientEventType(
  value: unknown,
): value is MultiplayerClientEventType {
  return (
    typeof value === 'string' &&
    (MULTIPLAYER_CLIENT_EVENT_TYPES as readonly string[]).includes(value)
  );
}

export function isValidMultiplayerServerEventType(
  value: unknown,
): value is MultiplayerServerEventType {
  return (
    typeof value === 'string' &&
    (MULTIPLAYER_SERVER_EVENT_TYPES as readonly string[]).includes(value)
  );
}
