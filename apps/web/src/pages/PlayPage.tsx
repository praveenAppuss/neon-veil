import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import type { GameBridge } from '@neon-veil/game';
import { GameHudOverlay } from '../features/game/GameHudOverlay';
import { GameOverOverlay } from '../features/game/GameOverOverlay';
import { clearPlayerDeath } from '../features/game/gameShellSlice';
import { PauseMenuOverlay } from '../features/game/PauseMenuOverlay';
import { PhaserCanvas } from '../features/game/PhaserCanvas';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Full-viewport playable game host mounting ForgottenDistrictScene
 * alongside the combat HUD, Pause Menu, and Game Over restart overlay.
 */
export function PlayPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const bridgeRef = useRef<GameBridge | null>(null);
  const { isPaused, districtName, sectorLabel, combatHud, deathSummary } = useAppSelector(
    (state) => state.gameShell,
  );

  const isDead = combatHud.health.isDead || deathSummary !== null;

  const handleBridgeReady = useCallback((bridge: GameBridge | null) => {
    bridgeRef.current = bridge;
  }, []);

  const handlePause = useCallback(() => {
    if (isDead) {
      return;
    }
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: true });
  }, [isDead]);

  const handleResume = useCallback(() => {
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: false });
  }, []);

  const handleRestart = useCallback(() => {
    audioFeedback.triggerConfirm();
    dispatch(clearPlayerDeath());
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_RESTART_DISTRICT, {});
  }, [dispatch]);

  const handleMainMenu = useCallback(() => {
    audioFeedback.triggerConfirm();
    navigate('/menu');
  }, [navigate]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#05070C]">
      <PhaserCanvas
        initialScene={SCENE_KEYS.FORGOTTEN_DISTRICT}
        fullBleed
        onBridgeReady={handleBridgeReady}
      />

      <GameHudOverlay
        districtName={districtName}
        sectorLabel={sectorLabel}
        combatHud={combatHud}
        isPaused={isPaused}
        isDead={isDead}
        onPauseClick={handlePause}
      />

      {isPaused && !isDead ? (
        <PauseMenuOverlay
          districtName={districtName}
          onResume={handleResume}
          onMainMenu={handleMainMenu}
        />
      ) : null}

      {isDead ? (
        <GameOverOverlay
          districtName={deathSummary?.districtName ?? districtName}
          enemiesDefeated={deathSummary?.enemiesDefeated ?? combatHud.enemies.defeatedCount}
          onRestart={handleRestart}
          onMainMenu={handleMainMenu}
        />
      ) : null}
    </div>
  );
}
