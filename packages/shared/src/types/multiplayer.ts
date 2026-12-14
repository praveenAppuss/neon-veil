import type { EnvironmentId } from '../constants/environments';
import {
  MULTIPLAYER_CHAT_MAX_LENGTH,
  isValidMultiplayerClientEventType,
  isValidMultiplayerServerEventType,
  isValidRoomCapacity,
  type MultiplayerSessionState,
  type PlayerPresenceStatus,
  type RoomStatus,
} from '../constants/multiplayer';
import type { ObjectiveType } from '../constants/game';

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

export type PlayerAnimationState = 'idle' | 'moving';

export interface CoopPlayerCombatState {
  playerId: string;
  displayName: string;
  avatarLabel: string;
  isHost: boolean;
  connected: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angleRad: number;
  animState: PlayerAnimationState;
  hp: number;
  maxHp: number;
  isDead: boolean;
  damageDealt: number;
  kills: number;
}

export interface CoopEnemyState {
  enemyId: string;
  archetype: string;
  isBoss: boolean;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  defeated: boolean;
}

export interface CoopObjectiveState {
  id: string;
  type: ObjectiveType;
  label: string;
  current: number;
  target: number;
  completed: boolean;
}

export interface CoopChatMessage {
  messageId: string;
  playerId: string;
  displayName: string;
  text: string;
  timestamp: string;
}

export interface CoopPlayerRewardSummary {
  playerId: string;
  displayName: string;
  xpEarned: number;
  creditsEarned: number;
  damageDealt: number;
  eliminations: number;
  bossContributed: boolean;
  rewardClaimId: string;
}

export interface CoopSessionSnapshot {
  sessionId: string;
  roomId: string;
  missionId: string;
  environmentId: EnvironmentId;
  status: 'active' | 'completed' | 'failed';
  waveNumber: number;
  totalWaves: number;
  players: CoopPlayerCombatState[];
  enemies: CoopEnemyState[];
  objectives: CoopObjectiveState[];
  chatHistory: CoopChatMessage[];
  startedAt: string;
}

export interface CoopMissionCompletedPayload {
  sessionId: string;
  roomId: string;
  missionId: string;
  bossDefeatedId: string | null;
  totalTeamEliminations: number;
  individualRewards: CoopPlayerRewardSummary[];
  completedAt: string;
}

export interface CoopClaimRewardResponse {
  sessionId: string;
  claimed: boolean;
  xpEarned: number;
  creditsEarned: number;
  newTotalXp: number;
  newLevel: number;
  multiplayerVictories: number;
}

export interface CoopMatchHistoryEntry {
  sessionId: string;
  missionId: string;
  xpEarned: number;
  creditsEarned: number;
  damageDealt: number;
  eliminations: number;
  completedAt: string;
}

export type MultiplayerClientEvent =
  | { type: 'ping'; timestamp: number }
  | { type: 'list_rooms' }
  | { type: 'create_room'; payload: CreateMultiplayerRoomRequest }
  | { type: 'join_room'; payload: { roomId: string } }
  | { type: 'leave_room'; payload: { roomId: string } }
  | { type: 'quick_match'; payload?: MultiplayerMatchmakingRequest }
  | { type: 'set_ready'; payload: { roomId: string; isReady: boolean } }
  | { type: 'start_session'; payload: { roomId: string } }
  | {
      type: 'player_sync';
      payload: {
        roomId: string;
        x: number;
        y: number;
        vx: number;
        vy: number;
        angleRad: number;
        animState: PlayerAnimationState;
        hp?: number;
        maxHp?: number;
      };
    }
  | {
      type: 'coop_attack';
      payload: {
        roomId: string;
        targetId: string;
        weaponId: string;
        rawDamage: number;
        isCritical?: boolean;
      };
    }
  | {
      type: 'coop_objective_action';
      payload: {
        roomId: string;
        actionType: 'collect_item' | 'activate_point' | 'reach_zone';
        targetId: string;
      };
    }
  | {
      type: 'team_chat';
      payload: {
        roomId: string;
        text: string;
      };
    };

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
        coopState?: CoopSessionSnapshot;
      };
    }
  | { type: 'coop_state_sync'; payload: { coopState: CoopSessionSnapshot } }
  | {
      type: 'player_state_updated';
      payload: { roomId: string; player: CoopPlayerCombatState };
    }
  | {
      type: 'coop_enemy_updated';
      payload: {
        roomId: string;
        enemy: CoopEnemyState;
        attackerPlayerId: string;
        damageApplied: number;
        attackerStats: { playerId: string; damageDealt: number; kills: number };
      };
    }
  | {
      type: 'coop_objective_updated';
      payload: {
        roomId: string;
        objectives: CoopObjectiveState[];
        notification?: string;
      };
    }
  | { type: 'coop_chat_message'; payload: { roomId: string; message: CoopChatMessage } }
  | { type: 'coop_mission_completed'; payload: CoopMissionCompletedPayload }
  | {
      type: 'coop_mission_failed';
      payload: { sessionId: string; roomId: string; reason: string };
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
    case 'player_sync': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as Record<string, unknown>;
      return (
        typeof p.roomId === 'string' &&
        p.roomId.length > 0 &&
        typeof p.x === 'number' &&
        Number.isFinite(p.x) &&
        typeof p.y === 'number' &&
        Number.isFinite(p.y) &&
        typeof p.vx === 'number' &&
        typeof p.vy === 'number' &&
        typeof p.angleRad === 'number' &&
        (p.animState === 'idle' || p.animState === 'moving')
      );
    }
    case 'coop_attack': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as Record<string, unknown>;
      return (
        typeof p.roomId === 'string' &&
        p.roomId.length > 0 &&
        typeof p.targetId === 'string' &&
        p.targetId.length > 0 &&
        typeof p.weaponId === 'string' &&
        typeof p.rawDamage === 'number' &&
        p.rawDamage > 0 &&
        p.rawDamage <= 500
      );
    }
    case 'coop_objective_action': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as Record<string, unknown>;
      return (
        typeof p.roomId === 'string' &&
        typeof p.targetId === 'string' &&
        (p.actionType === 'collect_item' ||
          p.actionType === 'activate_point' ||
          p.actionType === 'reach_zone')
      );
    }
    case 'team_chat': {
      if (!candidate.payload || typeof candidate.payload !== 'object') {
        return false;
      }
      const p = candidate.payload as Record<string, unknown>;
      return (
        typeof p.roomId === 'string' &&
        typeof p.text === 'string' &&
        p.text.trim().length > 0 &&
        p.text.trim().length <= MULTIPLAYER_CHAT_MAX_LENGTH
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
