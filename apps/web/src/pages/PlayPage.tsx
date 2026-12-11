import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BRIDGE_EVENT_NAMES, SCENE_KEYS } from '@neon-veil/shared';
import type { GameBridge } from '@neon-veil/game';
import { GameHudOverlay } from '../features/game/GameHudOverlay';
import { PauseMenuOverlay } from '../features/game/PauseMenuOverlay';
import { PhaserCanvas } from '../features/game/PhaserCanvas';
import { useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Full-viewport playable game host mounting ForgottenDistrictScene
 * alongside the minimal cyberpunk HUD and single Pause Menu overlay.
 */
export function PlayPage() {
  const navigate = useNavigate();
  const bridgeRef = useRef<GameBridge | null>(null);
  const { isPaused, districtName, sectorLabel } = useAppSelector((state) => state.gameShell);

  const handleBridgeReady = useCallback((bridge: GameBridge | null) => {
    bridgeRef.current = bridge;
  }, []);

  const handlePause = useCallback(() => {
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: true });
  }, []);

  const handleResume = useCallback(() => {
    audioFeedback.triggerConfirm();
    bridgeRef.current?.emit(BRIDGE_EVENT_NAMES.UI_SET_PAUSED, { paused: false });
  }, []);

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
        isPaused={isPaused}
        onPauseClick={handlePause}
      />

      {isPaused ? (
        <PauseMenuOverlay
          districtName={districtName}
          onResume={handleResume}
          onMainMenu={handleMainMenu}
        />
      ) : null}
    </div>
  );
}
