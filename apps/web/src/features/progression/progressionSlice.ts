import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_MISSION_ID,
  type MissionCompletedPayload,
  type PlayerProgressionSnapshot,
} from '@neon-veil/shared';
import {
  fetchBackendProgression,
  syncMissionCompletionToBackend,
} from '../../services/progressionService';

export const PROGRESSION_STORAGE_KEY = 'neon_veil_progression_v1';

export const DEFAULT_PROGRESSION: PlayerProgressionSnapshot = {
  totalXp: 0,
  level: 1,
  completedMissionIds: [],
  currentMissionId: DEFAULT_MISSION_ID,
  missionsCompletedCount: 0,
  totalEliminations: 0,
};

export interface ProgressionState extends PlayerProgressionSnapshot {
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
}

export function computeLevelFromXp(totalXp: number): number {
  return Math.max(1, Math.floor(Math.max(0, totalXp) / 300) + 1);
}

export function loadPersistedProgression(): PlayerProgressionSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_PROGRESSION, completedMissionIds: [] };
  }

  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PROGRESSION, completedMissionIds: [] };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgressionSnapshot>;
    const totalXp = typeof parsed.totalXp === 'number' && parsed.totalXp >= 0 ? parsed.totalXp : 0;
    return {
      totalXp,
      level: computeLevelFromXp(totalXp),
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds.filter((id): id is string => typeof id === 'string')
        : [],
      currentMissionId:
        typeof parsed.currentMissionId === 'string' && parsed.currentMissionId.length > 0
          ? parsed.currentMissionId
          : DEFAULT_MISSION_ID,
      missionsCompletedCount:
        typeof parsed.missionsCompletedCount === 'number' && parsed.missionsCompletedCount >= 0
          ? parsed.missionsCompletedCount
          : 0,
      totalEliminations:
        typeof parsed.totalEliminations === 'number' && parsed.totalEliminations >= 0
          ? parsed.totalEliminations
          : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESSION, completedMissionIds: [] };
  }
}

function saveProgressionLocally(snapshot: PlayerProgressionSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    // Store only non-sensitive gameplay progression (XP, level, mission IDs).
    window.localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors safely.
  }
}

function createInitialState(): ProgressionState {
  return {
    ...loadPersistedProgression(),
    syncStatus: 'idle',
  };
}

export const hydrateProgressionFromApi = createAsyncThunk<PlayerProgressionSnapshot, void>(
  'progression/hydrateFromApi',
  async () => {
    return await fetchBackendProgression();
  },
);

export const persistMissionCompletion = createAsyncThunk<
  PlayerProgressionSnapshot | null,
  MissionCompletedPayload
>('progression/persistMissionCompletion', async (completed) => {
  try {
    return await syncMissionCompletionToBackend({
      mission_id: completed.missionId,
      xp_earned: completed.rewards.totalXpEarned,
      enemies_eliminated: completed.rewards.enemiesEliminated,
      next_mission_id: completed.nextMissionId,
    });
  } catch {
    // Offline fallback: local non-sensitive progression remains preserved.
    return null;
  }
});

export const progressionSlice = createSlice({
  name: 'progression',
  initialState: createInitialState,
  reducers: {
    recordMissionCompletionLocal(state, action: PayloadAction<MissionCompletedPayload>) {
      const payload = action.payload;
      state.totalXp += payload.rewards.totalXpEarned;
      state.level = computeLevelFromXp(state.totalXp);
      state.missionsCompletedCount += 1;
      state.totalEliminations += payload.rewards.enemiesEliminated;
      if (!state.completedMissionIds.includes(payload.missionId)) {
        state.completedMissionIds.push(payload.missionId);
      }
      if (payload.nextMissionId) {
        state.currentMissionId = payload.nextMissionId;
      }
      saveProgressionLocally({
        totalXp: state.totalXp,
        level: state.level,
        completedMissionIds: [...state.completedMissionIds],
        currentMissionId: state.currentMissionId,
        missionsCompletedCount: state.missionsCompletedCount,
        totalEliminations: state.totalEliminations,
      });
    },
    setActiveMissionId(state, action: PayloadAction<string>) {
      state.currentMissionId = action.payload;
      saveProgressionLocally({
        totalXp: state.totalXp,
        level: state.level,
        completedMissionIds: [...state.completedMissionIds],
        currentMissionId: state.currentMissionId,
        missionsCompletedCount: state.missionsCompletedCount,
        totalEliminations: state.totalEliminations,
      });
    },
    resetProgression() {
      const fresh: PlayerProgressionSnapshot = {
        ...DEFAULT_PROGRESSION,
        completedMissionIds: [],
      };
      saveProgressionLocally(fresh);
      return { ...fresh, syncStatus: 'idle' as const };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateProgressionFromApi.pending, (state) => {
        state.syncStatus = 'syncing';
      })
      .addCase(hydrateProgressionFromApi.fulfilled, (state, action) => {
        state.syncStatus = 'synced';
        // Merge safely so higher local progression isn't overwritten by an empty DB.
        if (action.payload.totalXp >= state.totalXp) {
          state.totalXp = action.payload.totalXp;
          state.level = action.payload.level;
          state.completedMissionIds = action.payload.completedMissionIds;
          state.currentMissionId = action.payload.currentMissionId;
          state.missionsCompletedCount = action.payload.missionsCompletedCount;
          state.totalEliminations = action.payload.totalEliminations;
          saveProgressionLocally(action.payload);
        }
      })
      .addCase(hydrateProgressionFromApi.rejected, (state) => {
        state.syncStatus = 'offline';
      })
      .addCase(persistMissionCompletion.fulfilled, (state, action) => {
        if (action.payload) {
          state.syncStatus = 'synced';
        } else {
          state.syncStatus = 'offline';
        }
      });
  },
});

export const {
  recordMissionCompletionLocal,
  setActiveMissionId,
  resetProgression,
} = progressionSlice.actions;

export default progressionSlice.reducer;
