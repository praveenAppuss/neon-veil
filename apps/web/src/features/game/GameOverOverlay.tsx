import { Home, RotateCcw, Skull } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';

interface GameOverOverlayProps {
  districtName: string;
  enemiesDefeated: number;
  onRestart: () => void;
  onMainMenu: () => void;
}

/**
 * Game-over screen displayed when player integrity drops to zero.
 */
export function GameOverOverlay({
  districtName,
  enemiesDefeated,
  onRestart,
  onMainMenu,
}: GameOverOverlayProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      data-testid="game-over-overlay"
      className="nv-screen-enter absolute inset-0 z-30 flex items-center justify-center bg-[#060309]/85 p-6 backdrop-blur-sm"
    >
      <div className="nv-chamfer-panel w-full max-w-md border border-rose-500/50 bg-veil-charcoal/95 p-7 shadow-neon-crimson">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.26em] text-rose-300">
          <Skull className="h-4 w-4 text-veil-crimson" />
          <span>{GAME_IDENTITY.shortTitle} // Signal Lost</span>
        </div>

        <h2
          id="game-over-title"
          className="mt-2 font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-white"
        >
          NEURAL FLATLINE
        </h2>
        <p className="mt-1 font-mono text-xs uppercase tracking-wider text-veil-muted">
          {districtName}
        </p>

        <div className="mt-5 rounded border border-white/10 bg-veil-surface/75 px-4 py-3 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-veil-muted">Hostiles Neutralized</span>
            <span className="font-bold text-cyan-200">{enemiesDefeated}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2.5 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/20 px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RotateCcw className="h-4 w-4 text-veil-cyan" />
            <span>Restart District</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex items-center justify-center gap-2.5 rounded border border-white/15 bg-veil-surface/80 px-5 py-3 font-mono text-xs uppercase tracking-[0.18em] text-slate-200 transition-all hover:border-purple-400/50 hover:text-purple-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
