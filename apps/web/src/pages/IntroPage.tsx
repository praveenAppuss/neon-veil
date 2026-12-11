import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Radio } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { NeonButton } from '../components/ui/NeonButton';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Story introduction screen entered from NEW GAME on the Main Menu.
 */
export function IntroPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/menu');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-veil-muted transition-colors hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Menu</span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-purple-300">
            Prologue // Signal Briefing
          </span>
        </>
      }
    >
      <article className="nv-screen-enter mx-auto flex w-full max-w-3xl flex-col gap-7">
        <div className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 p-7 backdrop-blur-md sm:p-10">
          <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
            <Radio className="h-4 w-4" />
            <span>Encrypted Broadcast // Sector 01</span>
          </div>

          <div className="mt-4 space-y-2 border-b border-white/10 pb-6">
            <h1 className="nv-title-glow font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-white sm:text-5xl">
              {GAME_IDENTITY.shortTitle}
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.34em] text-purple-300 sm:text-sm">
              {GAME_IDENTITY.subtitle}
            </p>
          </div>

          <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-200 sm:text-lg">
            <p>
              In the rain-drowned megacity of <span className="text-cyan-300">Aethelgard-9</span>,
              an omnipresent artificial intelligence governs every district. Beneath its neural
              canopy—the Neon Veil—citizens surrender thought and memory for quiet compliance,
              losing the last remnants of human freedom.
            </p>
            <p>
              Tonight, an impossible transmission pierces the blackout. Unregistered, unyielding,
              and alive beneath the lower wards, <span className="text-purple-300">The Last Signal</span>{' '}
              may be humanity&apos;s final chance to fracture the system from within.
            </p>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-veil-muted">
              Objective: Breach the lower grid. Trace the source. Survive the Veil.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <NeonButton
              variant="ghost"
              onClick={() => {
                audioFeedback.triggerConfirm();
                navigate('/menu');
              }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Menu</span>
            </NeonButton>

            <button
              type="button"
              onClick={() => {
                audioFeedback.triggerConfirm();
                navigate('/engine');
              }}
              className="inline-flex items-center gap-2.5 rounded border border-cyan-300/70 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-neon-cyan transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4 text-veil-cyan" />
            </button>
          </div>
        </div>
      </article>
    </GameViewportLayout>
  );
}
