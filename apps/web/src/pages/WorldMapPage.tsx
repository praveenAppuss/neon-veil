import { ArrowLeft, Crosshair, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GAME_IDENTITY,
  STARTER_ENVIRONMENT_IDS,
  STARTER_MISSION_IDS,
  type EnvironmentId,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { clearPlayerDeath } from '../features/game/gameShellSlice';
import { selectWorldDeployment } from '../features/progression/progressionSlice';
import { WorldCommandMap } from '../features/world/WorldCommandMap';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * World Map & Environment Selection command screen (`/world`).
 */
export function WorldMapPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const progression = useAppSelector((state) => state.progression);

  const handleDeployMission = async (environmentId: EnvironmentId, missionId: string) => {
    audioFeedback.triggerConfirm();
    const result = await dispatch(selectWorldDeployment({ environmentId, missionId }));
    if (selectWorldDeployment.fulfilled.match(result)) {
      dispatch(clearPlayerDeath());
      navigate('/play');
    }
  };

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Main Menu</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/arsenal"
              className="inline-flex items-center gap-1.5 rounded border border-cyan-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-200 transition-colors hover:border-cyan-300"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Arsenal</span>
            </Link>

            <Link
              to="/progression"
              className="inline-flex items-center gap-1.5 rounded border border-purple-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-purple-200 transition-colors hover:border-purple-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Skill Tree</span>
            </Link>
          </div>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
              {GAME_IDENTITY.shortTitle} // Tactical Command
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              WORLD MAP &amp; SECTORS
            </h1>
          </div>
          <p className="font-mono text-xs text-veil-muted">
            Select an unlocked city sector and operation to deploy or replay.
          </p>
        </header>

        <WorldCommandMap
          currentEnvironmentId={progression.currentEnvironmentId ?? 'neon_city'}
          currentMissionId={progression.currentMissionId}
          unlockedEnvironmentIds={
            progression.unlockedEnvironmentIds ?? [...STARTER_ENVIRONMENT_IDS]
          }
          unlockedMissionIds={progression.unlockedMissionIds ?? [...STARTER_MISSION_IDS]}
          completedMissionIds={progression.completedMissionIds}
          missionResults={progression.missionResults ?? {}}
          defeatedBossIds={progression.defeatedBossIds ?? []}
          worldError={progression.worldError}
          onDeployMission={(envId, mId) => {
            void handleDeployMission(envId, mId);
          }}
        />
      </div>
    </GameViewportLayout>
  );
}
