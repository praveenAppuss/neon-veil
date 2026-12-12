import { useEffect } from 'react';
import { Compass, Crosshair, X } from 'lucide-react';
import {
  ENVIRONMENT_CATALOG,
  GAME_IDENTITY,
  getWorldMissionMeta,
  type EnvironmentId,
} from '@neon-veil/shared';

interface MissionIntroOverlayProps {
  visible: boolean;
  environmentId: EnvironmentId;
  missionId: string;
  reducedMotion?: boolean;
  onDismiss: () => void;
}

/**
 * Non-blocking tactical cinematic banner presented briefly at mission start
 * to reveal sector classification, mission title, and primary briefing without
 * locking player input.
 */
export function MissionIntroOverlay({
  visible,
  environmentId,
  missionId,
  reducedMotion = false,
  onDismiss,
}: MissionIntroOverlayProps) {
  useEffect(() => {
    if (!visible) {
      return;
    }
    const duration = reducedMotion ? 900 : 2800;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [visible, reducedMotion, onDismiss]);

  if (!visible) {
    return null;
  }

  const env = ENVIRONMENT_CATALOG[environmentId] ?? ENVIRONMENT_CATALOG.neon_city;
  const mission = getWorldMissionMeta(missionId);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="mission-intro-sequence"
      className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center px-4 sm:top-20"
    >
      <div
        className={`nv-chamfer-panel pointer-events-auto relative w-full max-w-xl border border-cyan-300/60 bg-veil-obsidian/90 px-6 py-4 shadow-neon-cyan backdrop-blur-md ${
          reducedMotion ? '' : 'nv-screen-enter'
        }`}
      >
        <button
          type="button"
          data-testid="skip-mission-intro"
          onClick={onDismiss}
          aria-label="Skip mission briefing"
          className="absolute right-3 top-3 rounded border border-white/15 bg-veil-charcoal/80 p-1 text-veil-muted transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-veil-cyan">
          <Compass className="h-3.5 w-3.5" style={{ color: env.accentHex }} />
          <span>
            {GAME_IDENTITY.shortTitle} // {env.sectorLabel}
          </span>
        </div>

        <h2
          data-testid="mission-intro-title"
          className="nv-title-glow mt-1 font-display text-2xl font-extrabold uppercase tracking-[0.14em] text-white sm:text-3xl"
        >
          {mission.title}
        </h2>

        <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-purple-200">
          <span className="inline-flex items-center gap-1">
            <Crosshair className="h-3 w-3 text-veil-cyan" />
            Sector: {env.name}
          </span>
          <span className="text-slate-500">//</span>
          <span>
            Threat Rating: {mission.difficultyRating}/5 ({mission.difficultyLabel})
          </span>
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-300">
          {mission.description}
        </p>
      </div>
    </div>
  );
}
