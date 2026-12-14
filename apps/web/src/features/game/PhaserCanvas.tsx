import { useEffect, useRef } from 'react';
import {
  BRIDGE_EVENT_NAMES,
  SCENE_KEYS,
  type EnvironmentId,
  type MissionCompletedPayload,
  type SceneKey,
  type SkillLevelsMap,
  type WeaponId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import { createNeonVeilGame, GameBridge, type NeonVeilGameInstance } from '@neon-veil/game';
import { ErrorState } from '../../components/feedback/ErrorState';
import { LoadingState } from '../../components/feedback/LoadingState';
import { useAppDispatch, useAppSelector } from '../../hooks/storeHooks';
import {
  resetEngineState,
  setActiveScene,
  setBossDefeated,
  setBossHud,
  setCombatHud,
  setDistrictInfo,
  setEngineBooting,
  setEngineError,
  setEngineReady,
  setEnvironmentEvent,
  setLevelUpEvent,
  setMissionCompleted,
  setMissionFailed,
  setMissionSnapshot,
  setPaused,
  setPlayerDied,
  setPreloadProgress,
} from './gameShellSlice';

interface PhaserCanvasProps {
  initialScene?: SceneKey;
  initialEnvironmentId?: EnvironmentId;
  initialMissionId?: string;
  initialTotalXp?: number;
  initialSkills?: SkillLevelsMap;
  initialLoadout?: (WeaponId | null)[];
  initialWeaponUpgrades?: WeaponUpgradesMap;
  fullBleed?: boolean;
  onBridgeReady?: (bridge: GameBridge | null) => void;
  onMissionCompleted?: (payload: MissionCompletedPayload) => void;
}

/**
 * React wrapper that mounts and manages the Phaser 3 canvas container,
 * synchronizing lifecycle, pause state, combat HUD, and mission events via GameBridge.
 */
export function PhaserCanvas({
  initialScene = SCENE_KEYS.MAIN_MENU,
  initialEnvironmentId,
  initialMissionId,
  initialTotalXp,
  initialSkills,
  initialLoadout,
  initialWeaponUpgrades,
  fullBleed = false,
  onBridgeReady,
  onMissionCompleted,
}: PhaserCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<GameBridge | null>(null);
  const initialSettingsRef = useRef(useAppSelector((state) => state.settings));
  const initialEnvironmentIdRef = useRef(initialEnvironmentId);
  const initialMissionIdRef = useRef(initialMissionId);
  const initialTotalXpRef = useRef(initialTotalXp);
  const initialSkillsRef = useRef(initialSkills);
  const initialLoadoutRef = useRef(initialLoadout);
  const initialWeaponUpgradesRef = useRef(initialWeaponUpgrades);
  const onMissionCompletedRef = useRef(onMissionCompleted);
  onMissionCompletedRef.current = onMissionCompleted;

  const dispatch = useAppDispatch();
  const { engineStatus, activeScene, preloadProgress, lastError } = useAppSelector(
    (state) => state.gameShell,
  );
  const settings = useAppSelector((state) => state.settings);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let instance: NeonVeilGameInstance | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const bridge = new GameBridge();
    bridgeRef.current = bridge;
    onBridgeReady?.(bridge);
    dispatch(setEngineBooting());

    const offScene = bridge.on(BRIDGE_EVENT_NAMES.SCENE_CHANGED, ({ scene }) => {
      dispatch(setActiveScene(scene));
    });
    const offPreload = bridge.on(BRIDGE_EVENT_NAMES.PRELOAD_PROGRESS, ({ progress }) => {
      dispatch(setPreloadProgress(progress));
    });
    const offReady = bridge.on(BRIDGE_EVENT_NAMES.ENGINE_READY, ({ activeScene: readyScene }) => {
      dispatch(setEngineReady(readyScene));
    });
    const offError = bridge.on(BRIDGE_EVENT_NAMES.ENGINE_ERROR, ({ message }) => {
      dispatch(setEngineError(message));
    });
    const offPause = bridge.on(BRIDGE_EVENT_NAMES.GAME_PAUSE_CHANGED, ({ paused }) => {
      dispatch(setPaused(paused));
    });
    const offDistrict = bridge.on(BRIDGE_EVENT_NAMES.GAME_DISTRICT_ENTERED, (info) => {
      dispatch(setDistrictInfo(info));
    });
    const offCombatHud = bridge.on(BRIDGE_EVENT_NAMES.GAME_COMBAT_HUD_UPDATED, (snapshot) => {
      dispatch(setCombatHud(snapshot));
    });
    const offPlayerDied = bridge.on(BRIDGE_EVENT_NAMES.GAME_PLAYER_DIED, (payload) => {
      dispatch(setPlayerDied(payload));
    });
    const offMissionUpdated = bridge.on(BRIDGE_EVENT_NAMES.GAME_MISSION_UPDATED, (snapshot) => {
      dispatch(setMissionSnapshot(snapshot));
    });
    const offMissionCompleted = bridge.on(BRIDGE_EVENT_NAMES.GAME_MISSION_COMPLETED, (payload) => {
      dispatch(setMissionCompleted(payload));
      onMissionCompletedRef.current?.(payload);
    });
    const offMissionFailed = bridge.on(BRIDGE_EVENT_NAMES.GAME_MISSION_FAILED, (payload) => {
      dispatch(setMissionFailed(payload));
    });
    const offLevelUp = bridge.on(BRIDGE_EVENT_NAMES.GAME_LEVEL_UP, (payload) => {
      dispatch(setLevelUpEvent(payload));
    });
    const offEnvEvent = bridge.on(BRIDGE_EVENT_NAMES.GAME_ENVIRONMENT_EVENT, (payload) => {
      dispatch(setEnvironmentEvent(payload));
    });
    const offBossUpdated = bridge.on(BRIDGE_EVENT_NAMES.GAME_BOSS_UPDATED, (snapshot) => {
      dispatch(setBossHud(snapshot));
    });
    const offBossDefeated = bridge.on(BRIDGE_EVENT_NAMES.GAME_BOSS_DEFEATED, (payload) => {
      dispatch(setBossDefeated(payload));
    });

    try {
      instance = createNeonVeilGame({
        parent: container,
        bridge,
        initialScene,
        initialSettings: initialSettingsRef.current,
        initialEnvironmentId: initialEnvironmentIdRef.current,
        initialMissionId: initialMissionIdRef.current,
        initialTotalXp: initialTotalXpRef.current,
        initialSkills: initialSkillsRef.current,
        initialLoadout: initialLoadoutRef.current,
        initialWeaponUpgrades: initialWeaponUpgradesRef.current,
      });

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (entry && instance) {
            instance.resize(entry.contentRect.width, entry.contentRect.height);
          }
        });
        resizeObserver.observe(container);
      }
    } catch (error) {
      dispatch(
        setEngineError(
          error instanceof Error ? error.message : 'Unable to initialize Phaser 3 engine.',
        ),
      );
    }

    return () => {
      offScene();
      offPreload();
      offReady();
      offError();
      offPause();
      offDistrict();
      offCombatHud();
      offPlayerDied();
      offMissionUpdated();
      offMissionCompleted();
      offMissionFailed();
      offLevelUp();
      offEnvEvent();
      offBossUpdated();
      offBossDefeated();
      resizeObserver?.disconnect();
      instance?.destroy();
      bridgeRef.current = null;
      onBridgeReady?.(null);
      dispatch(resetEngineState());
    };
  }, [dispatch, initialScene, onBridgeReady]);

  useEffect(() => {
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_APPLY_SETTINGS, settings);
  }, [settings]);

  useEffect(() => {
    if (initialSkills) {
      bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_APPLY_SKILLS, initialSkills);
    }
  }, [initialSkills]);

  useEffect(() => {
    if (initialLoadout) {
      bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_APPLY_LOADOUT, {
        equippedLoadout: initialLoadout,
        weaponUpgrades: initialWeaponUpgrades ?? {},
      });
    }
  }, [initialLoadout, initialWeaponUpgrades]);

  return (
    <div className={`relative flex w-full flex-col ${fullBleed ? 'h-full' : 'gap-3'}`}>
      <div
        className={`relative w-full overflow-hidden bg-[#07090F] ${
          fullBleed
            ? 'h-full flex-1'
            : 'aspect-video rounded-lg border border-cyan-400/25 shadow-neon-cyan'
        }`}
      >
        <div ref={containerRef} className="h-full w-full" data-testid="phaser-canvas-container" />

        {engineStatus === 'booting' || engineStatus === 'preloading' ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-veil-obsidian/70">
            <LoadingState
              label={`Booting Phaser 3 (${Math.round(preloadProgress * 100)}%)`}
            />
          </div>
        ) : null}

        {engineStatus === 'error' && lastError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-veil-obsidian/85 p-6">
            <div className="max-w-md">
              <ErrorState title="Phaser Engine Fault" message={lastError} />
            </div>
          </div>
        ) : null}
      </div>

      {!fullBleed ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-xs text-veil-muted">
          <span>Active Scene: {activeScene}</span>
          <span>Stage 6 Engine Shell — {activeScene}</span>
        </div>
      ) : null}
    </div>
  );
}
