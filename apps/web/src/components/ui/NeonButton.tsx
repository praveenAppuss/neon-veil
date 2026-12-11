import type { ButtonHTMLAttributes, ReactNode } from 'react';

type NeonButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NeonButtonVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<NeonButtonVariant, string> = {
  primary:
    'border-veil-cyan/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 hover:shadow-neon-cyan',
  secondary:
    'border-veil-violet/60 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25 hover:shadow-neon-violet',
  danger:
    'border-veil-crimson/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:shadow-neon-crimson',
  ghost:
    'border-veil-border bg-veil-surface/50 text-veil-muted hover:text-veil-text hover:border-slate-500/40',
};

export function NeonButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: NeonButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-md border px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-wider transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
