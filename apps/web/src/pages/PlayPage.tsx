import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BRIDGE_EVENT_NAMES,
  SCENE_KEYS,
  type MissionCompletedPayload,
} from '@neon-veil/shared';
import type { GameBridge } from '@neon-veil/game';
import { GameHudOverlay } from '../features/game/GameHudOverlay';
import { clearPlayerDeath } from '../features/game/gameShellSlice';
import { MissionResultOverlay } from '../features/game/MissionResultOverlay';
import { PauseMenuOverlay } from '../features/game/PauseMenuOverlay';
import { PhaserCanvas } from '../features/game/PhaserCanvas';
import {
  persistMissionCompletion,
  recordMissionCompletionLocal,
  setActiveMissionId,
} from '../features/progression/progressionSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Full-viewport playable mission host mounting ForgottenDistrictScene
 * alongside the mission/combat HUD, Pause Menu, and Mission Result overlays.
 */
export function PlayPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const bridgeRef = useRef<GameBridge | null>(null);
  const {
    isPaused,
    districtName,
    sectorLabel,
    combatHud,
    deathSummary,
    mission,
    missionCompleted,
    missionFailed,
    levelUpEvent,
    environmentEvent,
  } = useAppSelector((state) => state.gameShell);
  const progression = useAppSelector((state) => state.progression);

  const isDead = combatHud.health.isDead || deathSummary !== null;
  const effectiveFailure =
    missionFailed ??
    (isDead
      ? {
          missionId: mission?.missionId ?? progression.currentMissionId,
          missionTitle: mission?.missionTitle ?? 'MISSION 01: SIGNAL BREACH',
          reason: 'Neural Integrity Depleted',
          objectivesCompleted: mission?.objectives.filter((o) => o.completed).length ?? 0,
          totalObjectives: mission?.objectives.length ?? 0,
          enemiesEliminated: combatHud.enemies.defeatedCount,
          xpEarned: mission?.xpEarned ?? 0,
        }
      : null);

  const isEnded = missionCompleted !== null || effectiveFailure !== null;

  const handleBridgeReady = useCallback((bridge: GameBridge | null) => {
    bridgeRef.current = bridge;
  }, []);

  const handleMissionCompleted = useCallback(
    (payload: MissionCompletedPayload) => {
      dispatch(recordMissionCompletionLocal(payload));
      void dispatch(persistMissionCompletion(payload));
    },
    [dispatch],
  );

  const handlePause = useCallback(() => {
    if (isEnded) {
      return;
    }
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: true });
  }, [isEnded]);

  const handleResume = useCallback(() => {
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: false });
  }, []);

  const handleReplayOrRetry = useCallback(() => {
    audioFeedback.triggerConfirm();
    dispatch(clearPlayerDeath());
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_RESTART_DISTRICT, {});
  }, [dispatch]);

  const handleContinueNextMission = useCallback(
    (nextMissionId: string) => {
      audioFeedback.triggerConfirm();
      dispatch(setActiveMissionId(nextMissionId));
      dispatch(clearPlayerDeath());
      bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_START_MISSION, {
        missionId: nextMissionId,
      });
    },
    [dispatch],
  );

  const handleMainMenu = useCallback(() => {
    audioFeedback.triggerConfirm();
    navigate('/menu');
  }, [navigate]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#05070C]">
      <PhaserCanvas
        initialScene={SCENE_KEYS.FORGOTTEN_DISTRICT}
        initialEnvironmentId={progression.currentEnvironmentId}
        initialMissionId={progression.currentMissionId}
        initialTotalXp={progression.totalXp}
        initialSkills={progression.skillLevels}
        initialLoadout={progression.equippedLoadout}
        initialWeaponUpgrades={progression.weaponUpgrades}
        fullBleed
        onBridgeReady={handleBridgeReady}
        onMissionCompleted={handleMissionCompleted}
      />

      <GameHudOverlay
        districtName={districtName}
        sectorLabel={sectorLabel}
        combatHud={combatHud}
        mission={mission}
        playerLevel={progression.level}
        savedTotalXp={progression.totalXp}
        upgradePoints={progression.upgradePoints}
        levelUpEvent={levelUpEvent}
        environmentEvent={environmentEvent}
        isPaused={isPaused}
        isEnded={isEnded}
        onPauseClick={handlePause}
      />

      {isPaused && !isEnded ? (
        <PauseMenuOverlay
          districtName={districtName}
          onResume={handleResume}
          onMainMenu={handleMainMenu}
        />
      ) : null}

      {isEnded ? (
        <MissionResultOverlay
          completed={missionCompleted}
          failed={effectiveFailure}
          agentLevel={progression.level}
          upgradePoints={progression.upgradePoints}
          unlockedWeaponIds={progression.lastUnlockedWeaponIds}
          unlockedEnvironmentIds={progression.lastUnlockedEnvironmentIds}
          onContinueNextMission={handleContinueNextMission}
          onReplayOrRetry={handleReplayOrRetry}
          onOpenWorldMap={() => navigate('/world')}
          onOpenArsenal={() => navigate('/arsenal')}
          onOpenSkills={() => navigate('/progression')}
          onMainMenu={handleMainMenu}
        />
      ) : null}
    </div>
  );
}
