import { ArrowRight, Cpu, Radio, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Stage 3 cinematic cyberpunk landing page introducing NEON VEIL: THE LAST SIGNAL.
 */
export function LandingPage() {
  const navigate = useNavigate();

  const handlePlayNow = () => {
    audioFeedback.triggerConfirm();
    navigate('/menu');
  };

  return (
    <GameViewportLayout
      topSlot={
        <>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-400/25 bg-veil-charcoal/80 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-veil-cyan shadow-neon-cyan" />
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan-200">
              Aethelgard-9 // Grid Sector 04
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/engine"
              className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
            >
              <Cpu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Engine Shell</span>
            </Link>
            <Link
              to="/system"
              className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-purple-400/40 hover:text-purple-200"
            >
              <Radio className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Diagnostics</span>
            </Link>
          </div>
        </>
      }
    >
      <section className="nv-screen-enter mx-auto flex w-full max-w-4xl flex-col items-start gap-8 py-8 sm:py-12">
        <div className="inline-flex items-center gap-2 rounded border border-rose-500/35 bg-rose-950/30 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-rose-300">
          <ShieldAlert className="h-3.5 w-3.5 text-veil-crimson" />
          <span>Veil Suppression Protocol Active</span>
        </div>

        <div className="space-y-4">
          <h1 className="nv-title-glow font-display text-5xl font-extrabold uppercase tracking-[0.18em] text-white sm:text-7xl md:text-8xl">
            {GAME_IDENTITY.shortTitle}
          </h1>
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-gradient-to-r from-veil-cyan to-veil-violet sm:w-20" />
            <p className="font-mono text-sm font-semibold uppercase tracking-[0.38em] text-veil-cyan sm:text-lg">
              {GAME_IDENTITY.subtitle}
            </p>
          </div>
        </div>

        <div className="nv-chamfer-panel max-w-2xl border border-cyan-400/20 bg-veil-charcoal/80 p-6 backdrop-blur-md sm:p-7">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-purple-300">
            Transmission Intercept // Year 2148
          </p>
          <p className="mt-3 text-base leading-relaxed text-slate-200 sm:text-lg">
            Beneath the endless rain of Aethelgard-9, an artificial intelligence mesh rewrites human
            memory and silences dissent. From the flooded undercity, one rogue frequency still
            refuses to die—<span className="text-cyan-300">The Last Signal</span>. Break through the
            Neon Veil before the grid goes dark forever.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={handlePlayNow}
            onMouseEnter={() => audioFeedback.triggerHover()}
            className="group relative inline-flex items-center gap-3 overflow-hidden rounded border border-cyan-300/70 bg-gradient-to-r from-cyan-500/25 via-cyan-400/20 to-purple-500/25 px-8 py-4 font-display text-base font-bold uppercase tracking-[0.24em] text-white shadow-neon-cyan transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-200 hover:shadow-[0_0_34px_rgba(34,211,238,0.42)] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 active:translate-y-0"
          >
            <span>PLAY NOW</span>
            <ArrowRight className="h-5 w-5 text-veil-cyan transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <Link
            to="/intro"
            onMouseEnter={() => audioFeedback.triggerHover()}
            className="inline-flex items-center gap-2 rounded border border-purple-400/35 bg-veil-charcoal/75 px-6 py-4 font-mono text-xs uppercase tracking-[0.2em] text-purple-200 transition-all duration-200 hover:border-purple-300/70 hover:bg-purple-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            Story Briefing
          </Link>
        </div>

        <div className="grid w-full max-w-2xl grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
          <div className="rounded border border-white/10 bg-veil-charcoal/65 px-4 py-3 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-veil-muted">Genre</p>
            <p className="mt-1 font-display text-sm font-semibold tracking-wider text-slate-100">
              Cyberpunk Action RPG
            </p>
          </div>
          <div className="rounded border border-white/10 bg-veil-charcoal/65 px-4 py-3 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-veil-muted">Engine</p>
            <p className="mt-1 font-display text-sm font-semibold tracking-wider text-cyan-200">
              Phaser 3 + React
            </p>
          </div>
          <div className="rounded border border-white/10 bg-veil-charcoal/65 px-4 py-3 backdrop-blur-sm">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-veil-muted">
              Creator
            </p>
            <p className="mt-1 font-display text-sm font-semibold tracking-wider text-purple-200">
              {GAME_IDENTITY.developerCredit}
            </p>
          </div>
        </div>
      </section>
    </GameViewportLayout>
  );
}
