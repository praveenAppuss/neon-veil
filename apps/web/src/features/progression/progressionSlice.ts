import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_MISSION_ID,
  SKILL_CATALOG,
  computeLevelProgress,
  computePlayerAttributes,
  computeTotalPointsSpent,
  createDefaultSkillLevels,
  getSkillUpgradeCost,
  normalizeSkillLevels,
  type AuthUserSummary,
  type MissionCompletedPayload,
  type PlayerProgressionSnapshot,
  type SkillId,
} from '@neon-veil/shared';
import {
  loginAccount,
  logoutSession,
  registerAccount,
  type LoginPayload,
  type RegisterPayload,
} from '../../services/authService';
import {
  fetchBackendProgression,
  purchaseUpgradeOnBackend,
  syncMissionCompletionToBackend,
} from '../../services/progressionService';

export const PROGRESSION_STORAGE_KEY = 'neon_veil_progression_v1';

function buildDefaultSnapshot(): PlayerProgressionSnapshot {
  const skills = createDefaultSkillLevels();
  const lvl = computeLevelProgress(0);
  return {
    totalXp: 0,
    level: lvl.level,
    currentLevelXp: lvl.currentLevelXp,
    xpForNextLevel: lvl.xpForNextLevel,
    upgradePoints: 0,
    skillLevels: skills,
    attributes: computePlayerAttributes(skills),
    completedMissionIds: [],
    currentMissionId: DEFAULT_MISSION_ID,
    missionsCompletedCount: 0,
    totalEliminations: 0,
  };
}

export const DEFAULT_PROGRESSION: PlayerProgressionSnapshot = buildDefaultSnapshot();

export interface ProgressionState extends PlayerProgressionSnapshot {
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  processedClaimIds: string[];
  authUser: AuthUserSummary | null;
  authStatus: 'idle' | 'loading' | 'authenticated' | 'error';
  authError: string | null;
  upgradeError: string | null;
  lastUpgradedSkillId: SkillId | null;
}

export function loadPersistedProgression(): PlayerProgressionSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return buildDefaultSnapshot();
  }

  try {
    const raw = window.localStorage.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) {
      return buildDefaultSnapshot();
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgressionSnapshot>;
    const totalXp = typeof parsed.totalXp === 'number' && parsed.totalXp >= 0 ? parsed.totalXp : 0;
    const lvl = computeLevelProgress(totalXp);
    const skillLevels = normalizeSkillLevels(parsed.skillLevels);
    const spent = computeTotalPointsSpent(skillLevels);
    const derivedAvailable = Math.max(0, lvl.level - 1 - spent);
    const upgradePoints =
      typeof parsed.upgradePoints === 'number' && parsed.upgradePoints >= 0
        ? Math.min(lvl.level - 1, parsed.upgradePoints)
        : derivedAvailable;

    return {
      totalXp,
      level: lvl.level,
      currentLevelXp: lvl.currentLevelXp,
      xpForNextLevel: lvl.xpForNextLevel,
      upgradePoints,
      skillLevels,
      attributes: computePlayerAttributes(skillLevels),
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
    return buildDefaultSnapshot();
  }
}

function saveProgressionLocally(snapshot: PlayerProgressionSnapshot): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    // Store only non-sensitive gameplay progression (XP, level, skills, mission IDs).
    window.localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors safely.
  }
}

function toSnapshot(state: ProgressionState): PlayerProgressionSnapshot {
  return {
    totalXp: state.totalXp,
    level: state.level,
    currentLevelXp: state.currentLevelXp,
    xpForNextLevel: state.xpForNextLevel,
    upgradePoints: state.upgradePoints,
    skillLevels: { ...state.skillLevels },
    attributes: { ...state.attributes },
    completedMissionIds: [...state.completedMissionIds],
    currentMissionId: state.currentMissionId,
    missionsCompletedCount: state.missionsCompletedCount,
    totalEliminations: state.totalEliminations,
  };
}

function applySnapshotToState(state: ProgressionState, snap: PlayerProgressionSnapshot): void {
  state.totalXp = snap.totalXp;
  state.level = snap.level;
  state.currentLevelXp = snap.currentLevelXp;
  state.xpForNextLevel = snap.xpForNextLevel;
  state.upgradePoints = snap.upgradePoints;
  state.skillLevels = { ...snap.skillLevels };
  state.attributes = { ...snap.attributes };
  state.completedMissionIds = [...snap.completedMissionIds];
  state.currentMissionId = snap.currentMissionId;
  state.missionsCompletedCount = snap.missionsCompletedCount;
  state.totalEliminations = snap.totalEliminations;
}

function createInitialState(): ProgressionState {
  return {
    ...loadPersistedProgression(),
    syncStatus: 'idle',
    processedClaimIds: [],
    authUser: null,
    authStatus: 'idle',
    authError: null,
    upgradeError: null,
    lastUpgradedSkillId: null,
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
  MissionCompletedPayload,
  { state: { progression: ProgressionState } }
>('progression/persistMissionCompletion', async (completed, { getState }) => {
  if (!getState().progression.authUser) {
    return null;
  }
  try {
    return await syncMissionCompletionToBackend({
      mission_id: completed.missionId,
      reward_claim_id: completed.rewardClaimId,
      xp_earned: completed.rewards.totalXpEarned,
      enemies_eliminated: completed.rewards.enemiesEliminated,
      next_mission_id: completed.nextMissionId,
    });
  } catch {
    return null;
  }
});

export const purchaseSkillUpgrade = createAsyncThunk<
  { mode: 'backend'; snapshot: PlayerProgressionSnapshot; skillId: SkillId } | { mode: 'local'; skillId: SkillId },
  SkillId,
  { state: { progression: ProgressionState }; rejectValue: string }
>('progression/purchaseSkillUpgrade', async (skillId, { getState, rejectWithValue }) => {
  const state = getState().progression;
  const currentRank = state.skillLevels[skillId] ?? 0;
  const cost = getSkillUpgradeCost(skillId, currentRank);

  if (cost === null) {
    return rejectWithValue(`${SKILL_CATALOG[skillId].name} is already at maximum rank.`);
  }
  if (state.upgradePoints < cost) {
    return rejectWithValue(`Requires ${cost} Upgrade Point${cost > 1 ? 's' : ''}.`);
  }

  if (state.authUser) {
    try {
      const snapshot = await purchaseUpgradeOnBackend(skillId);
      return { mode: 'backend', snapshot, skillId };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to validate skill upgrade on backend.',
      );
    }
  }

  return { mode: 'local', skillId };
});

export const loginAndSyncProgression = createAsyncThunk<
  { user: AuthUserSummary; snapshot: PlayerProgressionSnapshot },
  LoginPayload,
  { rejectValue: string }
>('progression/loginAndSync', async (payload, { rejectWithValue }) => {
  try {
    const auth = await loginAccount(payload);
    const snapshot = await fetchBackendProgression();
    return { user: auth.user, snapshot };
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : 'Sign in failed.');
  }
});

export const registerAndSyncProgression = createAsyncThunk<
  { user: AuthUserSummary; snapshot: PlayerProgressionSnapshot },
  RegisterPayload,
  { rejectValue: string }
>('progression/registerAndSync', async (payload, { rejectWithValue }) => {
  try {
    const auth = await registerAccount(payload);
    const snapshot = await fetchBackendProgression();
    return { user: auth.user, snapshot };
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : 'Registration failed.');
  }
});

export const progressionSlice = createSlice({
  name: 'progression',
  initialState: createInitialState,
  reducers: {
    recordMissionCompletionLocal(state, action: PayloadAction<MissionCompletedPayload>) {
      const payload = action.payload;
      if (state.processedClaimIds.includes(payload.rewardClaimId)) {
        return;
      }
      state.processedClaimIds.push(payload.rewardClaimId);
      if (state.processedClaimIds.length > 50) {
        state.processedClaimIds.shift();
      }

      const previousLevel = state.level;
      state.totalXp += payload.rewards.totalXpEarned;
      const lvl = computeLevelProgress(state.totalXp);
      state.level = lvl.level;
      state.currentLevelXp = lvl.currentLevelXp;
      state.xpForNextLevel = lvl.xpForNextLevel;

      if (lvl.level > previousLevel) {
        state.upgradePoints += lvl.level - previousLevel;
      }

      state.missionsCompletedCount += 1;
      state.totalEliminations += payload.rewards.enemiesEliminated;
      if (!state.completedMissionIds.includes(payload.missionId)) {
        state.completedMissionIds.push(payload.missionId);
      }
      if (payload.nextMissionId) {
        state.currentMissionId = payload.nextMissionId;
      }
      saveProgressionLocally(toSnapshot(state));
    },
    setActiveMissionId(state, action: PayloadAction<string>) {
      state.currentMissionId = action.payload;
      saveProgressionLocally(toSnapshot(state));
    },
    clearUpgradeFeedback(state) {
      state.upgradeError = null;
      state.lastUpgradedSkillId = null;
    },
    logoutAccount(state) {
      logoutSession();
      state.authUser = null;
      state.authStatus = 'idle';
      state.authError = null;
      state.syncStatus = 'offline';
    },
    resetProgression() {
      const fresh = buildDefaultSnapshot();
      saveProgressionLocally(fresh);
      return {
        ...fresh,
        syncStatus: 'idle' as const,
        processedClaimIds: [],
        authUser: null,
        authStatus: 'idle' as const,
        authError: null,
        upgradeError: null,
        lastUpgradedSkillId: null,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateProgressionFromApi.pending, (state) => {
        state.syncStatus = 'syncing';
      })
      .addCase(hydrateProgressionFromApi.fulfilled, (state, action) => {
        state.syncStatus = 'synced';
        applySnapshotToState(state, action.payload);
        saveProgressionLocally(action.payload);
      })
      .addCase(hydrateProgressionFromApi.rejected, (state) => {
        state.syncStatus = 'offline';
      })
      .addCase(persistMissionCompletion.fulfilled, (state, action) => {
        if (action.payload) {
          state.syncStatus = 'synced';
          applySnapshotToState(state, action.payload);
          saveProgressionLocally(action.payload);
        } else {
          state.syncStatus = 'offline';
        }
      })
      .addCase(purchaseSkillUpgrade.pending, (state) => {
        state.upgradeError = null;
      })
      .addCase(purchaseSkillUpgrade.fulfilled, (state, action) => {
        state.upgradeError = null;
        state.lastUpgradedSkillId = action.payload.skillId;

        if (action.payload.mode === 'backend') {
          state.syncStatus = 'synced';
          applySnapshotToState(state, action.payload.snapshot);
          saveProgressionLocally(action.payload.snapshot);
        } else {
          const skillId = action.payload.skillId;
          const rank = state.skillLevels[skillId] ?? 0;
          const cost = getSkillUpgradeCost(skillId, rank);
          if (cost !== null && state.upgradePoints >= cost) {
            state.upgradePoints -= cost;
            state.skillLevels[skillId] = rank + 1;
            state.attributes = computePlayerAttributes(state.skillLevels);
            saveProgressionLocally(toSnapshot(state));
          }
        }
      })
      .addCase(purchaseSkillUpgrade.rejected, (state, action) => {
        state.upgradeError = action.payload ?? 'Skill upgrade failed.';
      })
      .addCase(loginAndSyncProgression.pending, (state) => {
        state.authStatus = 'loading';
        state.authError = null;
      })
      .addCase(loginAndSyncProgression.fulfilled, (state, action) => {
        state.authStatus = 'authenticated';
        state.authUser = action.payload.user;
        state.syncStatus = 'synced';
        applySnapshotToState(state, action.payload.snapshot);
        saveProgressionLocally(action.payload.snapshot);
      })
      .addCase(loginAndSyncProgression.rejected, (state, action) => {
        state.authStatus = 'error';
        state.authError = action.payload ?? 'Sign in failed.';
      })
      .addCase(registerAndSyncProgression.pending, (state) => {
        state.authStatus = 'loading';
        state.authError = null;
      })
      .addCase(registerAndSyncProgression.fulfilled, (state, action) => {
        state.authStatus = 'authenticated';
        state.authUser = action.payload.user;
        state.syncStatus = 'synced';
        applySnapshotToState(state, action.payload.snapshot);
        saveProgressionLocally(action.payload.snapshot);
      })
      .addCase(registerAndSyncProgression.rejected, (state, action) => {
        state.authStatus = 'error';
        state.authError = action.payload ?? 'Registration failed.';
      });
  },
});

export const {
  recordMissionCompletionLocal,
  setActiveMissionId,
  clearUpgradeFeedback,
  logoutAccount,
  resetProgression,
} = progressionSlice.actions;

export default progressionSlice.reducer;
