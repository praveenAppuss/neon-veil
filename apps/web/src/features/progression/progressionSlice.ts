import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  BOSS_CATALOG,
  BOSS_IDS,
  DEFAULT_ENVIRONMENT_ID,
  DEFAULT_EQUIPPED_LOADOUT,
  DEFAULT_MISSION_ID,
  ENVIRONMENT_IDS,
  SKILL_CATALOG,
  STARTER_ENVIRONMENT_IDS,
  STARTER_MISSION_IDS,
  STARTER_WEAPON_IDS,
  WEAPON_IDS,
  canPurchaseWeaponUpgrade,
  computeLevelProgress,
  computePlayerAttributes,
  computeTotalPointsSpent,
  createDefaultSkillLevels,
  evaluateEnvironmentUnlocks,
  evaluateMissionUnlocks,
  evaluateWeaponUnlocks,
  getSkillUpgradeCost,
  getWorldMissionMeta,
  normalizeSkillLevels,
  normalizeWeaponUpgradeLevels,
  type AuthUserSummary,
  type BossId,
  type EnvironmentId,
  type MissionCompletedPayload,
  type MissionCompletionRecord,
  type PlayerProgressionSnapshot,
  type SkillId,
  type WeaponId,
  type WeaponUnlockRecord,
  type WeaponUpgradeStatId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import {
  loginAccount,
  logoutSession,
  registerAccount,
  type LoginPayload,
  type RegisterPayload,
} from '../../services/authService';
import {
  equipWeaponOnBackend,
  fetchBackendProgression,
  purchaseUpgradeOnBackend,
  purchaseWeaponUpgradeOnBackend,
  selectWorldTargetOnBackend,
  syncMissionCompletionToBackend,
} from '../../services/progressionService';

export const PROGRESSION_STORAGE_KEY = 'neon_veil_progression_v1';

function isValidEnvironmentId(value: unknown): value is EnvironmentId {
  return typeof value === 'string' && (ENVIRONMENT_IDS as readonly string[]).includes(value);
}

function isValidWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && (WEAPON_IDS as readonly string[]).includes(value);
}

function isValidBossId(value: unknown): value is BossId {
  return typeof value === 'string' && (BOSS_IDS as readonly string[]).includes(value);
}

function buildStarterUnlockHistory(): WeaponUnlockRecord[] {
  return STARTER_WEAPON_IDS.map((weaponId) => ({
    weaponId,
    unlockedAt: 'Initial Deployment',
    source: 'Starter Issue',
  }));
}

function normalizeLoadout(raw?: Array<WeaponId | null> | null): (WeaponId | null)[] {
  const base: (WeaponId | null)[] = Array.isArray(raw)
    ? [0, 1, 2].map((idx) => (isValidWeaponId(raw[idx]) ? raw[idx] : null))
    : [...DEFAULT_EQUIPPED_LOADOUT];
  if (base.every((slot) => slot === null)) {
    return [...DEFAULT_EQUIPPED_LOADOUT];
  }
  return base;
}

function normalizeUpgradesMap(raw?: WeaponUpgradesMap | null): WeaponUpgradesMap {
  const result: WeaponUpgradesMap = {};
  if (!raw || typeof raw !== 'object') {
    return result;
  }
  for (const weaponId of WEAPON_IDS) {
    const entry = raw[weaponId];
    if (entry) {
      result[weaponId] = normalizeWeaponUpgradeLevels(entry);
    }
  }
  return result;
}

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
    weaponCredits: 100,
    ownedWeaponIds: [...STARTER_WEAPON_IDS],
    equippedLoadout: [...DEFAULT_EQUIPPED_LOADOUT],
    weaponUpgrades: {},
    weaponUnlockHistory: buildStarterUnlockHistory(),
    unlockedEnvironmentIds: [...STARTER_ENVIRONMENT_IDS],
    unlockedMissionIds: [...STARTER_MISSION_IDS],
    currentEnvironmentId: DEFAULT_ENVIRONMENT_ID,
    missionResults: {},
    defeatedBossIds: [],
  };
}

export const DEFAULT_PROGRESSION: PlayerProgressionSnapshot = buildDefaultSnapshot();

export interface ProgressionState extends PlayerProgressionSnapshot {
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  processedClaimIds: string[];
  processedWeaponTxIds: string[];
  authUser: AuthUserSummary | null;
  authStatus: 'idle' | 'loading' | 'authenticated' | 'error';
  authError: string | null;
  upgradeError: string | null;
  lastUpgradedSkillId: SkillId | null;
  weaponUpgradeError: string | null;
  lastUpgradedWeaponId: WeaponId | null;
  lastUnlockedWeaponIds: WeaponId[];
  lastUnlockedEnvironmentIds: EnvironmentId[];
  worldError: string | null;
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

    const completedMissionIds = Array.isArray(parsed.completedMissionIds)
      ? parsed.completedMissionIds.filter((id): id is string => typeof id === 'string')
      : [];

    const ownedSet = new Set<WeaponId>(STARTER_WEAPON_IDS);
    if (Array.isArray(parsed.ownedWeaponIds)) {
      for (const w of parsed.ownedWeaponIds) {
        if (isValidWeaponId(w)) {
          ownedSet.add(w);
        }
      }
    }
    const derivedUnlocks = evaluateWeaponUnlocks({
      ownedWeaponIds: [...ownedSet],
      totalXp,
      level: lvl.level,
      completedMissionIds,
    });
    for (const w of derivedUnlocks) {
      ownedSet.add(w);
    }

    const ownedWeaponIds = [...ownedSet];
    const filteredLoadout: (WeaponId | null)[] = normalizeLoadout(parsed.equippedLoadout).map(
      (w): WeaponId | null => (w && ownedSet.has(w) ? w : null),
    );
    const equippedLoadout: (WeaponId | null)[] = filteredLoadout.every((w) => w === null)
      ? [...DEFAULT_EQUIPPED_LOADOUT]
      : filteredLoadout;

    const weaponUnlockHistory: WeaponUnlockRecord[] = Array.isArray(parsed.weaponUnlockHistory)
      ? parsed.weaponUnlockHistory.filter((item): item is WeaponUnlockRecord =>
          Boolean(item && isValidWeaponId(item.weaponId)),
        )
      : buildStarterUnlockHistory();

    const envSet = new Set<EnvironmentId>(STARTER_ENVIRONMENT_IDS);
    if (Array.isArray(parsed.unlockedEnvironmentIds)) {
      for (const e of parsed.unlockedEnvironmentIds) {
        if (isValidEnvironmentId(e)) {
          envSet.add(e);
        }
      }
    }
    const addedEnvs = evaluateEnvironmentUnlocks({
      unlockedEnvironmentIds: [...envSet],
      completedMissionIds,
      level: lvl.level,
    });
    for (const e of addedEnvs) {
      envSet.add(e);
    }
    const derivedUnlockedEnvs = [...envSet];

    const missionSet = new Set<string>(STARTER_MISSION_IDS);
    if (Array.isArray(parsed.unlockedMissionIds)) {
      for (const m of parsed.unlockedMissionIds) {
        if (typeof m === 'string' && m.length > 0) {
          missionSet.add(m);
        }
      }
    }
    const addedMissions = evaluateMissionUnlocks({
      unlockedEnvironmentIds: derivedUnlockedEnvs,
      unlockedMissionIds: [...missionSet],
      completedMissionIds,
      level: lvl.level,
    });
    for (const m of addedMissions) {
      missionSet.add(m);
    }
    const derivedUnlockedMissions = [...missionSet];

    return {
      totalXp,
      level: lvl.level,
      currentLevelXp: lvl.currentLevelXp,
      xpForNextLevel: lvl.xpForNextLevel,
      upgradePoints,
      skillLevels,
      attributes: computePlayerAttributes(skillLevels),
      completedMissionIds,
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
      weaponCredits:
        typeof parsed.weaponCredits === 'number' && parsed.weaponCredits >= 0
          ? parsed.weaponCredits
          : 100,
      ownedWeaponIds,
      equippedLoadout,
      weaponUpgrades: normalizeUpgradesMap(parsed.weaponUpgrades),
      weaponUnlockHistory,
      unlockedEnvironmentIds: derivedUnlockedEnvs,
      unlockedMissionIds: derivedUnlockedMissions,
      currentEnvironmentId:
        isValidEnvironmentId(parsed.currentEnvironmentId) &&
        derivedUnlockedEnvs.includes(parsed.currentEnvironmentId)
          ? parsed.currentEnvironmentId
          : DEFAULT_ENVIRONMENT_ID,
      missionResults:
        parsed.missionResults && typeof parsed.missionResults === 'object'
          ? (parsed.missionResults as Record<string, MissionCompletionRecord>)
          : {},
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds)
        ? parsed.defeatedBossIds.filter(isValidBossId)
        : [],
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
    // Store only non-sensitive gameplay progression (XP, level, skills, arsenal loadout).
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
    weaponCredits: state.weaponCredits,
    ownedWeaponIds: [...state.ownedWeaponIds],
    equippedLoadout: [...state.equippedLoadout],
    weaponUpgrades: normalizeUpgradesMap(state.weaponUpgrades),
    weaponUnlockHistory: [...state.weaponUnlockHistory],
    unlockedEnvironmentIds: [...(state.unlockedEnvironmentIds ?? STARTER_ENVIRONMENT_IDS)],
    unlockedMissionIds: [...(state.unlockedMissionIds ?? STARTER_MISSION_IDS)],
    currentEnvironmentId: state.currentEnvironmentId ?? DEFAULT_ENVIRONMENT_ID,
    missionResults: { ...(state.missionResults ?? {}) },
    defeatedBossIds: [...(state.defeatedBossIds ?? [])],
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
  state.weaponCredits = typeof snap.weaponCredits === 'number' ? snap.weaponCredits : state.weaponCredits;
  state.ownedWeaponIds = Array.isArray(snap.ownedWeaponIds)
    ? [...snap.ownedWeaponIds]
    : state.ownedWeaponIds;
  state.equippedLoadout = Array.isArray(snap.equippedLoadout)
    ? normalizeLoadout(snap.equippedLoadout)
    : state.equippedLoadout;
  state.weaponUpgrades = snap.weaponUpgrades
    ? normalizeUpgradesMap(snap.weaponUpgrades)
    : state.weaponUpgrades;
  state.weaponUnlockHistory = Array.isArray(snap.weaponUnlockHistory)
    ? [...snap.weaponUnlockHistory]
    : state.weaponUnlockHistory;
  state.unlockedEnvironmentIds = Array.isArray(snap.unlockedEnvironmentIds)
    ? [...snap.unlockedEnvironmentIds]
    : state.unlockedEnvironmentIds;
  state.unlockedMissionIds = Array.isArray(snap.unlockedMissionIds)
    ? [...snap.unlockedMissionIds]
    : state.unlockedMissionIds;
  state.currentEnvironmentId = snap.currentEnvironmentId ?? state.currentEnvironmentId;
  state.missionResults = snap.missionResults ? { ...snap.missionResults } : state.missionResults;
  state.defeatedBossIds = Array.isArray(snap.defeatedBossIds)
    ? [...snap.defeatedBossIds]
    : state.defeatedBossIds;
}

function createInitialState(): ProgressionState {
  return {
    ...loadPersistedProgression(),
    syncStatus: 'idle',
    processedClaimIds: [],
    processedWeaponTxIds: [],
    authUser: null,
    authStatus: 'idle',
    authError: null,
    upgradeError: null,
    lastUpgradedSkillId: null,
    weaponUpgradeError: null,
    lastUpgradedWeaponId: null,
    lastUnlockedWeaponIds: [],
    lastUnlockedEnvironmentIds: [],
    worldError: null,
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
      boss_defeated_id: completed.bossDefeatedId ?? null,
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

export const equipWeaponToSlot = createAsyncThunk<
  | { mode: 'backend'; snapshot: PlayerProgressionSnapshot }
  | { mode: 'local'; weaponId: WeaponId | null; slotIndex: 0 | 1 | 2 },
  { weaponId: WeaponId | null; slotIndex: 0 | 1 | 2 },
  { state: { progression: ProgressionState }; rejectValue: string }
>('progression/equipWeaponToSlot', async ({ weaponId, slotIndex }, { getState, rejectWithValue }) => {
  const state = getState().progression;
  if (weaponId !== null && !state.ownedWeaponIds.includes(weaponId)) {
    return rejectWithValue('Weapon is still locked.');
  }

  if (weaponId === null) {
    const remaining = state.equippedLoadout.filter((item, idx) => idx !== slotIndex && item !== null);
    if (remaining.length === 0) {
      return rejectWithValue('At least one weapon must remain equipped.');
    }
  }

  if (state.authUser) {
    try {
      const snapshot = await equipWeaponOnBackend({ weapon_id: weaponId, slot_index: slotIndex });
      return { mode: 'backend', snapshot };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to update weapon loadout on backend.',
      );
    }
  }

  return { mode: 'local', weaponId, slotIndex };
});

export const purchaseWeaponUpgrade = createAsyncThunk<
  | { mode: 'backend'; snapshot: PlayerProgressionSnapshot; weaponId: WeaponId }
  | {
      mode: 'local';
      weaponId: WeaponId;
      statId: WeaponUpgradeStatId;
      cost: number;
      transactionId: string;
    },
  { weaponId: WeaponId; statId: WeaponUpgradeStatId },
  { state: { progression: ProgressionState }; rejectValue: string }
>(
  'progression/purchaseWeaponUpgrade',
  async ({ weaponId, statId }, { getState, rejectWithValue }) => {
    const state = getState().progression;
    const validation = canPurchaseWeaponUpgrade({
      owned: state.ownedWeaponIds.includes(weaponId),
      upgrades: state.weaponUpgrades[weaponId],
      stat: statId,
      weaponCredits: state.weaponCredits,
      playerLevel: state.level,
    });

    if (!validation.allowed) {
      return rejectWithValue(validation.reason ?? 'Upgrade unavailable.');
    }

    const transactionId = `wu-${weaponId}-${statId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (state.authUser) {
      try {
        const snapshot = await purchaseWeaponUpgradeOnBackend({
          weapon_id: weaponId,
          stat_id: statId,
          transaction_id: transactionId,
        });
        return { mode: 'backend', snapshot, weaponId };
      } catch (error) {
        return rejectWithValue(
          error instanceof Error ? error.message : 'Unable to validate weapon upgrade on backend.',
        );
      }
    }

    return {
      mode: 'local',
      weaponId,
      statId,
      cost: validation.cost,
      transactionId,
    };
  },
);

export const selectWorldDeployment = createAsyncThunk<
  | { mode: 'backend'; snapshot: PlayerProgressionSnapshot }
  | { mode: 'local'; environmentId: EnvironmentId; missionId: string },
  { environmentId: EnvironmentId; missionId: string },
  { state: { progression: ProgressionState }; rejectValue: string }
>('progression/selectWorldDeployment', async ({ environmentId, missionId }, { getState, rejectWithValue }) => {
  const state = getState().progression;
  const unlockedEnvs = state.unlockedEnvironmentIds ?? [...STARTER_ENVIRONMENT_IDS];
  const unlockedMissions = state.unlockedMissionIds ?? [...STARTER_MISSION_IDS];

  if (!unlockedEnvs.includes(environmentId)) {
    return rejectWithValue('Environment sector is still locked.');
  }
  if (!unlockedMissions.includes(missionId)) {
    return rejectWithValue('Selected operation is still locked.');
  }
  const missionMeta = getWorldMissionMeta(missionId);
  if (missionMeta.environmentId !== environmentId) {
    return rejectWithValue('Selected operation does not belong to this environment.');
  }

  if (state.authUser) {
    try {
      const snapshot = await selectWorldTargetOnBackend({
        environment_id: environmentId,
        mission_id: missionId,
      });
      return { mode: 'backend', snapshot };
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Unable to validate deployment on backend.',
      );
    }
  }

  return { mode: 'local', environmentId, missionId };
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

      let bossCreditsBonus = 0;
      if (payload.bossDefeatedId && isValidBossId(payload.bossDefeatedId)) {
        const defeated = state.defeatedBossIds ?? [];
        if (!defeated.includes(payload.bossDefeatedId)) {
          state.defeatedBossIds = [...defeated, payload.bossDefeatedId];
          bossCreditsBonus = BOSS_CATALOG[payload.bossDefeatedId]?.creditsBonus ?? 0;
        }
      }

      const creditsEarned =
        payload.weaponCreditsEarned ??
        90 + payload.rewards.enemiesEliminated * 15 + bossCreditsBonus;
      state.weaponCredits += creditsEarned;

      state.missionsCompletedCount += 1;
      state.totalEliminations += payload.rewards.enemiesEliminated;
      if (!state.completedMissionIds.includes(payload.missionId)) {
        state.completedMissionIds.push(payload.missionId);
      }

      const prevResults = { ...(state.missionResults ?? {}) };
      const existing = prevResults[payload.missionId];
      prevResults[payload.missionId] = {
        completions: (existing?.completions ?? 0) + 1,
        bestXp: Math.max(existing?.bestXp ?? 0, payload.rewards.totalXpEarned),
        bestEliminations: Math.max(
          existing?.bestEliminations ?? 0,
          payload.rewards.enemiesEliminated,
        ),
        lastCompletedAt: new Date().toISOString(),
      };
      state.missionResults = prevResults;

      const unlockedEnvs = state.unlockedEnvironmentIds ?? [...STARTER_ENVIRONMENT_IDS];
      const addedEnvs = evaluateEnvironmentUnlocks({
        unlockedEnvironmentIds: unlockedEnvs,
        completedMissionIds: state.completedMissionIds,
        level: state.level,
      });
      if (addedEnvs.length > 0) {
        state.unlockedEnvironmentIds = [...unlockedEnvs, ...addedEnvs];
      }
      state.lastUnlockedEnvironmentIds = addedEnvs;

      const unlockedMissions = state.unlockedMissionIds ?? [...STARTER_MISSION_IDS];
      const addedMissions = evaluateMissionUnlocks({
        unlockedEnvironmentIds: state.unlockedEnvironmentIds ?? unlockedEnvs,
        unlockedMissionIds: unlockedMissions,
        completedMissionIds: state.completedMissionIds,
        level: state.level,
      });
      if (addedMissions.length > 0) {
        state.unlockedMissionIds = [...unlockedMissions, ...addedMissions];
      }

      if (payload.nextMissionId) {
        state.currentMissionId = payload.nextMissionId;
        state.currentEnvironmentId = getWorldMissionMeta(payload.nextMissionId).environmentId;
      } else {
        state.currentEnvironmentId = getWorldMissionMeta(payload.missionId).environmentId;
      }

      const newlyUnlocked = evaluateWeaponUnlocks({
        ownedWeaponIds: state.ownedWeaponIds,
        totalXp: state.totalXp,
        level: state.level,
        completedMissionIds: state.completedMissionIds,
      });

      if (newlyUnlocked.length > 0) {
        const nowIso = new Date().toISOString();
        for (const weaponId of newlyUnlocked) {
          state.ownedWeaponIds.push(weaponId);
          state.weaponUnlockHistory.push({
            weaponId,
            unlockedAt: nowIso,
            source: `Mission: ${payload.missionTitle}`,
          });
        }
      }
      state.lastUnlockedWeaponIds = newlyUnlocked;

      saveProgressionLocally(toSnapshot(state));
    },
    setActiveMissionId(state, action: PayloadAction<string>) {
      state.currentMissionId = action.payload;
      state.currentEnvironmentId = getWorldMissionMeta(action.payload).environmentId;
      saveProgressionLocally(toSnapshot(state));
    },
    applyBackendXpSnapshot(state, action: PayloadAction<{ totalXp: number }>) {
      const previousLevel = state.level;
      state.totalXp = Math.max(state.totalXp, action.payload.totalXp);
      const lvl = computeLevelProgress(state.totalXp);
      state.level = lvl.level;
      state.currentLevelXp = lvl.currentLevelXp;
      state.xpForNextLevel = lvl.xpForNextLevel;
      if (lvl.level > previousLevel) {
        state.upgradePoints += lvl.level - previousLevel;
      }
      saveProgressionLocally(toSnapshot(state));
    },
    clearUpgradeFeedback(state) {
      state.upgradeError = null;
      state.lastUpgradedSkillId = null;
    },
    clearWeaponFeedback(state) {
      state.weaponUpgradeError = null;
      state.lastUpgradedWeaponId = null;
      state.lastUnlockedWeaponIds = [];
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
        processedWeaponTxIds: [],
        authUser: null,
        authStatus: 'idle' as const,
        authError: null,
        upgradeError: null,
        lastUpgradedSkillId: null,
        weaponUpgradeError: null,
        lastUpgradedWeaponId: null,
        lastUnlockedWeaponIds: [],
        lastUnlockedEnvironmentIds: [],
        worldError: null,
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
      .addCase(equipWeaponToSlot.pending, (state) => {
        state.weaponUpgradeError = null;
      })
      .addCase(equipWeaponToSlot.fulfilled, (state, action) => {
        state.weaponUpgradeError = null;
        if (action.payload.mode === 'backend') {
          state.syncStatus = 'synced';
          applySnapshotToState(state, action.payload.snapshot);
          saveProgressionLocally(action.payload.snapshot);
        } else {
          const { weaponId, slotIndex } = action.payload;
          const nextLoadout = [...state.equippedLoadout];
          if (weaponId === null) {
            nextLoadout[slotIndex] = null;
          } else {
            const existingIdx = nextLoadout.indexOf(weaponId);
            if (existingIdx >= 0 && existingIdx !== slotIndex) {
              nextLoadout[existingIdx] = nextLoadout[slotIndex];
            }
            nextLoadout[slotIndex] = weaponId;
          }
          state.equippedLoadout = normalizeLoadout(nextLoadout);
          saveProgressionLocally(toSnapshot(state));
        }
      })
      .addCase(equipWeaponToSlot.rejected, (state, action) => {
        state.weaponUpgradeError = action.payload ?? 'Unable to equip weapon.';
      })
      .addCase(purchaseWeaponUpgrade.pending, (state) => {
        state.weaponUpgradeError = null;
      })
      .addCase(purchaseWeaponUpgrade.fulfilled, (state, action) => {
        state.weaponUpgradeError = null;
        state.lastUpgradedWeaponId = action.payload.weaponId;
        if (action.payload.mode === 'backend') {
          state.syncStatus = 'synced';
          applySnapshotToState(state, action.payload.snapshot);
          saveProgressionLocally(action.payload.snapshot);
        } else {
          const { weaponId, statId, cost, transactionId } = action.payload;
          if (state.processedWeaponTxIds.includes(transactionId)) {
            return;
          }
          if (state.weaponCredits >= cost) {
            state.weaponCredits -= cost;
            const currentRanks = normalizeWeaponUpgradeLevels(state.weaponUpgrades[weaponId]);
            currentRanks[statId] += 1;
            state.weaponUpgrades[weaponId] = currentRanks;
            state.processedWeaponTxIds.push(transactionId);
            saveProgressionLocally(toSnapshot(state));
          }
        }
      })
      .addCase(purchaseWeaponUpgrade.rejected, (state, action) => {
        state.weaponUpgradeError = action.payload ?? 'Weapon upgrade failed.';
      })
      .addCase(selectWorldDeployment.pending, (state) => {
        state.worldError = null;
      })
      .addCase(selectWorldDeployment.fulfilled, (state, action) => {
        state.worldError = null;
        if (action.payload.mode === 'backend') {
          state.syncStatus = 'synced';
          applySnapshotToState(state, action.payload.snapshot);
          saveProgressionLocally(action.payload.snapshot);
        } else {
          state.currentEnvironmentId = action.payload.environmentId;
          state.currentMissionId = action.payload.missionId;
          saveProgressionLocally(toSnapshot(state));
        }
      })
      .addCase(selectWorldDeployment.rejected, (state, action) => {
        state.worldError = action.payload ?? 'Deployment selection failed.';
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
  applyBackendXpSnapshot,
  clearUpgradeFeedback,
  clearWeaponFeedback,
  logoutAccount,
  resetProgression,
} = progressionSlice.actions;

export default progressionSlice.reducer;
