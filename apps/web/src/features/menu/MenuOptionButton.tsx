import type { ReactNode } from 'react';
import { ChevronRight, Lock } from 'lucide-react';
import { audioFeedback } from '../../services/audioFeedback';

interface MenuOptionButtonProps {
  indexLabel: string;
  label: string;
  description: string;
  icon: ReactNode;
  disabled?: boolean;
  disabledBadge?: string;
  accent?: 'cyan' | 'violet';
  onClick?: () => void;
}

/**
 * Tactile cyberpunk command button for the NEON VEIL main menu.
 */
export function MenuOptionButton({
  indexLabel,
  label,
  description,
  icon,
  disabled = false,
  disabledBadge,
  accent = 'cyan',
  onClick,
}: MenuOptionButtonProps) {
  const accentStyles =
    accent === 'cyan'
      ? 'hover:border-cyan-300/65 hover:bg-cyan-500/10 focus-visible:ring-cyan-300 group-hover:text-cyan-200'
      : 'hover:border-purple-300/65 hover:bg-purple-500/10 focus-visible:ring-purple-300 group-hover:text-purple-200';

  const barColor = accent === 'cyan' ? 'bg-veil-cyan' : 'bg-veil-violet';

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled}
      onClick={() => {
        if (disabled) {
          return;
        }
        audioFeedback.triggerConfirm();
        onClick?.();
      }}
      onMouseEnter={() => {
        if (!disabled) {
          audioFeedback.triggerHover();
        }
      }}
      className={`group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded border px-5 py-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 ${
        disabled
          ? 'cursor-not-allowed border-white/10 bg-veil-charcoal/45 opacity-55'
          : `border-white/15 bg-veil-charcoal/80 backdrop-blur-md hover:translate-x-1 ${accentStyles}`
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 transition-opacity duration-200 ${
          disabled ? 'bg-slate-600 opacity-40' : `${barColor} opacity-35 group-hover:opacity-100`
        }`}
      />

      <div className="flex items-center gap-4 pl-2">
        <span className="font-mono text-xs tracking-widest text-veil-muted">{indexLabel}</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded border ${
            disabled
              ? 'border-white/10 bg-slate-900/70 text-slate-500'
              : 'border-white/15 bg-veil-surface/80 text-veil-cyan'
          }`}
        >
          {icon}
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-display text-lg font-bold uppercase tracking-[0.18em] text-white">
              {label}
            </span>
            {disabled && disabledBadge ? (
              <span className="inline-flex items-center gap-1 rounded border border-rose-500/35 bg-rose-950/35 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-rose-300">
                <Lock className="h-2.5 w-2.5" />
                {disabledBadge}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-veil-muted">{description}</p>
        </div>
      </div>

      {!disabled ? (
        <ChevronRight className="h-5 w-5 shrink-0 text-veil-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-veil-cyan" />
      ) : null}
    </button>
  );
}
