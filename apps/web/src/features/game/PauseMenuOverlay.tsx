import { useEffect, useRef } from 'react';
import { Home, Play, Volume2, VolumeX } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';

interface PauseMenuOverlayProps {
  districtName: string;
  isMuted?: boolean;
  onToggleMute?: () => void;
  onResume: () => void;
  onMainMenu: () => void;
}

/**
 * Single modal pause menu overlay displayed over the paused Phaser canvas.
 */
export function PauseMenuOverlay({
  districtName,
  isMuted = false,
  onToggleMute,
  onResume,
  onMainMenu,
}: PauseMenuOverlayProps) {
  const resumeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    resumeBtnRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-menu-title"
      data-testid="pause-menu-overlay"
      className="nv-screen-enter absolute inset-0 z-30 flex items-center justify-center bg-[#04060B]/80 p-6 backdrop-blur-sm"
    >
      <div className="nv-chamfer-panel w-full max-w-md border border-cyan-400/40 bg-veil-charcoal/95 p-7 shadow-neon-cyan">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-veil-cyan">
          {GAME_IDENTITY.shortTitle} // Neural Link Suspended
        </p>
        <h2
          id="pause-menu-title"
          className="mt-1.5 font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-white"
        >
          GAME PAUSED
        </h2>
        <p className="mt-1 font-mono text-xs uppercase tracking-wider text-purple-300">
          {districtName}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            ref={resumeBtnRef}
            type="button"
            onClick={onResume}
            className="inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded border border-cyan-300/70 bg-gradient-to-r from-cyan-500/25 to-purple-500/20 px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <Play className="h-4 w-4 text-veil-cyan" />
            <span>Resume</span>
          </button>

          {onToggleMute ? (
            <button
              type="button"
              data-testid="pause-mute-toggle"
              onClick={onToggleMute}
              className="inline-flex items-center justify-center gap-2.5 rounded border border-white/15 bg-veil-surface/80 px-5 py-2.5 font-mono text-xs uppercase tracking-[0.18em] text-slate-200 transition-all hover:border-cyan-400/50 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-rose-300" />
              ) : (
                <Volume2 className="h-4 w-4 text-veil-cyan" />
              )}
              <span>{isMuted ? 'Audio Muted (Unmute)' : 'Audio Active (Mute)'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex items-center justify-center gap-2.5 rounded border border-white/15 bg-veil-surface/80 px-5 py-3 font-mono text-xs uppercase tracking-[0.18em] text-slate-200 transition-all hover:border-purple-400/50 hover:text-purple-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>

        <p className="mt-5 text-center font-mono text-[11px] text-veil-muted">
          Press ESC or click Resume to return to the district.
        </p>
      </div>
    </div>
  );
}
