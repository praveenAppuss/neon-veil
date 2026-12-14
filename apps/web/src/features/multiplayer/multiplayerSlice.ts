import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  MULTIPLAYER_CHAT_MAX_HISTORY,
  type CoopClaimRewardResponse,
  type CoopMatchHistoryEntry,
  type CoopMissionCompletedPayload,
  type CoopSessionSnapshot,
  type MultiplayerConnectionStatus,
  type MultiplayerPlayerIdentity,
  type MultiplayerPresenceSnapshot,
  type MultiplayerRoomInfo,
  type MultiplayerServerEvent,
} from '@neon-veil/shared';
import {
  claimCoopRewardOnBackend,
  fetchCoopMatchHistory,
} from '../../services/multiplayerConnectionManager';
import { applyBackendXpSnapshot } from '../progression/progressionSlice';

export interface ActiveMultiplayerSession {
  sessionId: string;
  startedAt: string;
  room: MultiplayerRoomInfo;
}

export interface CoopFailureState {
  sessionId: string;
  roomId: string;
  reason: string;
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
  coopState: CoopSessionSnapshot | null;
  coopCompletion: CoopMissionCompletedPayload | null;
  coopFailure: CoopFailureState | null;
  coopNotification: string | null;
  claimStatus: 'idle' | 'claiming' | 'claimed' | 'error';
  claimResult: CoopClaimRewardResponse | null;
  claimError: string | null;
  matchHistory: CoopMatchHistoryEntry[];
  historyLoading: boolean;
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
  coopState: null,
  coopCompletion: null,
  coopFailure: null,
  coopNotification: null,
  claimStatus: 'idle',
  claimResult: null,
  claimError: null,
  matchHistory: [],
  historyLoading: false,
};

export const claimCoopSessionReward = createAsyncThunk<
  CoopClaimRewardResponse,
  string,
  { rejectValue: string }
>('multiplayer/claimCoopSessionReward', async (sessionId, { dispatch, rejectWithValue }) => {
  try {
    const result = await claimCoopRewardOnBackend(sessionId);
    if (result.claimed) {
      dispatch(applyBackendXpSnapshot({ totalXp: result.newTotalXp }));
    }
    return result;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to claim co-op session rewards.';
    return rejectWithValue(message);
  }
});

export const loadCoopMatchHistory = createAsyncThunk<
  CoopMatchHistoryEntry[],
  void,
  { rejectValue: string }
>('multiplayer/loadCoopMatchHistory', async (_, { rejectWithValue }) => {
  try {
    const response = await fetchCoopMatchHistory();
    return response.entries;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load co-op match history.';
    return rejectWithValue(message);
  }
});

function clearCoopSessionFields(state: MultiplayerState) {
  state.coopState = null;
  state.coopCompletion = null;
  state.coopFailure = null;
  state.coopNotification = null;
  state.claimStatus = 'idle';
  state.claimResult = null;
  state.claimError = null;
}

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
        clearCoopSessionFields(state);
      }
    },
    clearMultiplayerError(state) {
      state.connectionError = null;
      state.serverError = null;
    },
    clearCoopNotification(state) {
      state.coopNotification = null;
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
          clearCoopSessionFields(state);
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
            clearCoopSessionFields(state);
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
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            const target = state.coopState.players.find(
              (p) => p.playerId === event.payload.playerId,
            );
            if (target) {
              target.connected = false;
              state.coopNotification = `${target.displayName} disconnected from squad.`;
            }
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
          clearCoopSessionFields(state);
          state.coopState = event.payload.coopState ?? null;
          state.coopNotification = 'Co-op tactical link established.';
          const idx = state.rooms.findIndex((r) => r.roomId === event.payload.room.roomId);
          if (idx >= 0) {
            state.rooms[idx] = event.payload.room;
          }
          break;
        }
        case 'coop_state_sync': {
          state.coopState = event.payload.coopState;
          break;
        }
        case 'player_state_updated': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            const idx = state.coopState.players.findIndex(
              (p) => p.playerId === event.payload.player.playerId,
            );
            if (idx >= 0) {
              state.coopState.players[idx] = event.payload.player;
            } else {
              state.coopState.players.push(event.payload.player);
            }
          }
          break;
        }
        case 'coop_enemy_updated': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            const enemyIdx = state.coopState.enemies.findIndex(
              (e) => e.enemyId === event.payload.enemy.enemyId,
            );
            if (enemyIdx >= 0) {
              state.coopState.enemies[enemyIdx] = event.payload.enemy;
            } else {
              state.coopState.enemies.push(event.payload.enemy);
            }
            const attacker = state.coopState.players.find(
              (p) => p.playerId === event.payload.attackerStats.playerId,
            );
            if (attacker) {
              attacker.damageDealt = event.payload.attackerStats.damageDealt;
              attacker.kills = event.payload.attackerStats.kills;
            }
            if (event.payload.enemy.defeated) {
              state.coopNotification = `${event.payload.enemy.name} neutralized!`;
            }
          }
          break;
        }
        case 'coop_objective_updated': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            state.coopState.objectives = event.payload.objectives;
            if (event.payload.notification) {
              state.coopNotification = event.payload.notification;
            }
          }
          break;
        }
        case 'coop_chat_message': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            const exists = state.coopState.chatHistory.some(
              (m) => m.messageId === event.payload.message.messageId,
            );
            if (!exists) {
              state.coopState.chatHistory.push(event.payload.message);
              if (state.coopState.chatHistory.length > MULTIPLAYER_CHAT_MAX_HISTORY) {
                state.coopState.chatHistory = state.coopState.chatHistory.slice(
                  -MULTIPLAYER_CHAT_MAX_HISTORY,
                );
              }
            }
          }
          break;
        }
        case 'coop_mission_completed': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            state.coopState.status = 'completed';
          }
          state.coopCompletion = event.payload;
          state.coopNotification = 'Co-op Mission Completed!';
          break;
        }
        case 'coop_mission_failed': {
          if (state.coopState && state.coopState.roomId === event.payload.roomId) {
            state.coopState.status = 'failed';
          }
          state.coopFailure = event.payload;
          state.coopNotification = 'Co-op Mission Failed.';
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
  extraReducers: (builder) => {
    builder
      .addCase(claimCoopSessionReward.pending, (state) => {
        state.claimStatus = 'claiming';
        state.claimError = null;
      })
      .addCase(claimCoopSessionReward.fulfilled, (state, action) => {
        state.claimStatus = 'claimed';
        state.claimResult = action.payload;
        state.claimError = null;
      })
      .addCase(claimCoopSessionReward.rejected, (state, action) => {
        state.claimStatus = 'error';
        state.claimError = action.payload ?? 'Unable to claim co-op rewards.';
      })
      .addCase(loadCoopMatchHistory.pending, (state) => {
        state.historyLoading = true;
      })
      .addCase(loadCoopMatchHistory.fulfilled, (state, action) => {
        state.historyLoading = false;
        state.matchHistory = action.payload;
      })
      .addCase(loadCoopMatchHistory.rejected, (state) => {
        state.historyLoading = false;
      });
  },
});

export const {
  setConnectionSnapshot,
  clearMultiplayerError,
  clearCoopNotification,
  applyServerEvent,
  resetMultiplayerState,
} = multiplayerSlice.actions;

export default multiplayerSlice.reducer;
