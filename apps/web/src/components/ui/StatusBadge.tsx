type BadgeTone = 'cyan' | 'violet' | 'emerald' | 'crimson' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_STYLES: Record<BadgeTone, string> = {
  cyan: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300',
  violet: 'border-purple-400/40 bg-purple-500/10 text-purple-300',
  emerald: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
  crimson: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  neutral: 'border-slate-600/50 bg-slate-800/70 text-slate-300',
};

const DOT_STYLES: Record<BadgeTone, string> = {
  cyan: 'bg-cyan-400',
  violet: 'bg-purple-400',
  emerald: 'bg-emerald-400',
  crimson: 'bg-rose-400',
  neutral: 'bg-slate-400',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider ${TONE_STYLES[tone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[tone]}`} />
      {label}
    </span>
  );
}
