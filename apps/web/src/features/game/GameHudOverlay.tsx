import { Pause, Shield } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';

interface GameHudOverlayProps {
  districtName: string;
  sectorLabel: string;
  isPaused: boolean;
  onPauseClick: () => void;
}

/**
 * Minimal cyberpunk in-game HUD showing game identity, current district,
 * prototype integrity placeholder, keyboard hints, and pause button.
 */
export function GameHudOverlay({
  districtName,
  sectorLabel,
  isPaused,
  onPauseClick,
}: GameHudOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top HUD Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-veil-cyan">
            <span>{GAME_IDENTITY.shortTitle}</span>
            <span className="text-slate-600">//</span>
            <span className="text-purple-300">{sectorLabel}</span>
          </div>
          <h2 className="mt-0.5 font-display text-lg font-bold uppercase tracking-[0.14em] text-white sm:text-xl">
            {districtName}
          </h2>

          {/* Prototype Health Placeholder */}
          <div className="mt-2.5 space-y-1">
            <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-wider">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Shield className="h-3 w-3 text-veil-cyan" />
                Integrity (Prototype)
              </span>
              <span className="text-cyan-200">100 / 100</span>
            </div>
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-slate-800/90 sm:w-56">
              <div className="h-full w-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-400" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPauseClick}
          disabled={isPaused}
          aria-label="Pause Game"
          className="pointer-events-auto inline-flex items-center gap-2 rounded border border-cyan-400/40 bg-veil-charcoal/85 px-3.5 py-2 font-mono text-xs uppercase tracking-wider text-cyan-200 backdrop-blur-md transition-all hover:border-cyan-300 hover:bg-cyan-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-50"
        >
          <Pause className="h-3.5 w-3.5" />
          <span>Pause</span>
          <span className="rounded border border-white/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-veil-muted">
            ESC
          </span>
        </button>
      </div>

      {/* Bottom HUD Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 rounded border border-white/10 bg-veil-charcoal/80 px-3.5 py-2 font-mono text-[11px] text-slate-300 backdrop-blur-md">
          <span>
            <kbd className="rounded border border-cyan-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-cyan-200">
              WASD
            </kbd>{' '}
            /{' '}
            <kbd className="rounded border border-cyan-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-cyan-200">
              ARROWS
            </kbd>{' '}
            Move
          </span>
          <span className="text-slate-600">|</span>
          <span>
            <kbd className="rounded border border-purple-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-purple-200">
              ESC
            </kbd>{' '}
            Pause
          </span>
        </div>

        <span className="rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[10px] tracking-wider text-veil-muted backdrop-blur-sm">
          {GAME_IDENTITY.developerCredit}
        </span>
      </div>
    </div>
  );
}
