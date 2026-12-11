import { ArrowLeft, Award, Code2, Cpu, Sparkles } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { NeonButton } from '../../components/ui/NeonButton';

interface CreditsPanelProps {
  onBack: () => void;
}

/**
 * Credits & attribution screen for NEON VEIL: THE LAST SIGNAL.
 */
export function CreditsPanel({ onBack }: CreditsPanelProps) {
  return (
    <section className="nv-screen-enter mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="nv-chamfer-panel border border-purple-400/30 bg-veil-charcoal/85 p-6 backdrop-blur-md sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-veil-cyan">
              System Dossier // Credits
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.18em] text-white sm:text-4xl">
              {GAME_IDENTITY.shortTitle}
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.32em] text-purple-300">
              {GAME_IDENTITY.subtitle}
            </p>
          </div>
          <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-200">
            v{GAME_IDENTITY.version}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded border border-cyan-400/25 bg-veil-surface/75 p-4 shadow-neon-cyan sm:col-span-2">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-veil-cyan">
              <Award className="h-4 w-4" />
              <span>Creator &amp; Lead Developer</span>
            </div>
            <p className="mt-2 font-display text-2xl font-bold tracking-wider text-white">
              {GAME_IDENTITY.developerCredit}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-veil-muted">
              Original game concept, worldbuilding, system architecture, and progressive full-stack
              implementation.
            </p>
          </div>

          <div className="rounded border border-white/10 bg-veil-surface/60 p-4">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-purple-300">
              <Cpu className="h-4 w-4" />
              <span>Client &amp; Engine</span>
            </div>
            <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-slate-300">
              <li>React + TypeScript + Vite</li>
              <li>Tailwind CSS Design System</li>
              <li>Phaser 3 Action RPG Engine</li>
            </ul>
          </div>

          <div className="rounded border border-white/10 bg-veil-surface/60 p-4">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-cyan-300">
              <Code2 className="h-4 w-4" />
              <span>Backend &amp; Architecture</span>
            </div>
            <ul className="mt-2.5 space-y-1.5 font-mono text-xs text-slate-300">
              <li>Python + FastAPI + Pydantic v2</li>
              <li>SQLAlchemy 2 + Alembic + PostgreSQL</li>
              <li>Redux Toolkit + Typed Event Bridge</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="flex items-center gap-2 font-mono text-xs text-veil-muted">
            <Sparkles className="h-3.5 w-3.5 text-veil-violet" />
            <span>Original cyberpunk visual identity — zero proprietary assets.</span>
          </div>
          <NeonButton variant="primary" onClick={onBack}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Menu</span>
          </NeonButton>
        </div>
      </div>
    </section>
  );
}
