import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  MultiplayerConnectionStatus,
  MultiplayerPlayerIdentity,
  MultiplayerPresenceSnapshot,
  MultiplayerRoomInfo,
  MultiplayerServerEvent,
} from '@neon-veil/shared';

export interface ActiveMultiplayerSession {
  sessionId: string;
  startedAt: string;
  room: MultiplayerRoomInfo;
}

export interface MultiplayerState {
  connectionStatus: MultiplayerConnectionStatus;
  reconnectAttempt: number;
  connectionError: string | null;
  serverError: string | null;
  latencyMs: number | null;
  localPlayer: MultiplayerPlayerIdentity | null;
  presence: MultiplayerPresenceSnapshot;
  rooms: MultiplayerRoomInfo[];
  currentRoom: MultiplayerRoomInfo | null;
  activeSession: ActiveMultiplayerSession | null;
}

const initialState: MultiplayerState = {
  connectionStatus: 'disconnected',
  reconnectAttempt: 0,
  connectionError: null,
  serverError: null,
  latencyMs: null,
  localPlayer: null,
  presence: {
    onlinePlayers: 0,
    activeRooms: 0,
    players: [],
  },
  rooms: [],
  currentRoom: null,
  activeSession: null,
};

export const multiplayerSlice = createSlice({
  name: 'multiplayer',
  initialState,
  reducers: {
    setConnectionSnapshot(
      state,
      action: PayloadAction<{
        status: MultiplayerConnectionStatus;
        reconnectAttempt: number;
        errorMessage: string | null;
      }>,
    ) {
      state.connectionStatus = action.payload.status;
      state.reconnectAttempt = action.payload.reconnectAttempt;
      state.connectionError = action.payload.errorMessage;
      if (action.payload.status === 'disconnected') {
        state.currentRoom = null;
        state.activeSession = null;
        state.localPlayer = null;
        state.latencyMs = null;
      }
    },
    clearMultiplayerError(state) {
      state.connectionError = null;
      state.serverError = null;
    },
    applyServerEvent(state, action: PayloadAction<MultiplayerServerEvent>) {
      const event = action.payload;

      switch (event.type) {
        case 'connected': {
          state.connectionStatus = 'connected';
          state.connectionError = null;
          state.serverError = null;
          state.localPlayer = event.payload.player;
          state.presence = event.payload.presence;
          state.rooms = event.payload.rooms;
          break;
        }
        case 'pong': {
          if (typeof event.payload.clientTimestamp === 'number') {
            state.latencyMs = Math.max(0, Date.now() - event.payload.clientTimestamp);
          }
          break;
        }
        case 'presence_updated': {
          state.presence = event.payload;
          break;
        }
        case 'rooms_list': {
          state.rooms = event.payload.rooms;
          if (state.currentRoom) {
            const refreshed = event.payload.rooms.find(
              (r) => r.roomId === state.currentRoom?.roomId,
            );
            if (refreshed) {
              state.currentRoom = refreshed;
            }
          }
          break;
        }
        case 'room_joined': {
          state.currentRoom = event.payload.room;
          state.activeSession = null;
          state.serverError = null;
          const idx = state.rooms.findIndex((r) => r.roomId === event.payload.room.roomId);
          if (idx >= 0) {
            state.rooms[idx] = event.payload.room;
          } else {
            state.rooms.unshift(event.payload.room);
          }
          break;
        }
        case 'room_updated': {
          const room = event.payload.room;
          if (state.currentRoom && state.currentRoom.roomId === room.roomId) {
            state.currentRoom = room;
          }
          const idx = state.rooms.findIndex((r) => r.roomId === room.roomId);
          if (idx >= 0) {
            state.rooms[idx] = room;
          }
          break;
        }
        case 'room_left': {
          if (state.currentRoom && state.currentRoom.roomId === event.payload.roomId) {
            state.currentRoom = null;
            state.activeSession = null;
          }
          break;
        }
        case 'player_joined': {
          if (state.currentRoom && state.currentRoom.roomId === event.payload.roomId) {
            const exists = state.currentRoom.players.some(
              (p) => p.playerId === event.payload.player.playerId,
            );
            if (!exists) {
              state.currentRoom.players.push(event.payload.player);
              state.currentRoom.playerCount = state.currentRoom.players.length;
            }
          }
          break;
        }
        case 'player_left': {
          if (state.currentRoom && state.currentRoom.roomId === event.payload.roomId) {
            state.currentRoom.players = state.currentRoom.players.filter(
              (p) => p.playerId !== event.payload.playerId,
            );
            state.currentRoom.playerCount = state.currentRoom.players.length;
          }
          break;
        }
        case 'session_started': {
          state.currentRoom = event.payload.room;
          state.activeSession = {
            sessionId: event.payload.sessionId,
            startedAt: event.payload.startedAt,
            room: event.payload.room,
          };
          const idx = state.rooms.findIndex((r) => r.roomId === event.payload.room.roomId);
          if (idx >= 0) {
            state.rooms[idx] = event.payload.room;
          }
          break;
        }
        case 'error': {
          state.serverError = `${event.payload.code}: ${event.payload.message}`;
          break;
        }
      }
    },
    resetMultiplayerState() {
      return initialState;
    },
  },
});

export const {
  setConnectionSnapshot,
  clearMultiplayerError,
  applyServerEvent,
  resetMultiplayerState,
} = multiplayerSlice.actions;

export default multiplayerSlice.reducer;
