import type { ButtonHTMLAttributes, ReactNode } from 'react';

type NeonButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
type NeonButtonSize = 'sm' | 'md' | 'lg';

interface NeonButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NeonButtonVariant;
  size?: NeonButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<NeonButtonVariant, string> = {
  primary:
    'border-veil-cyan/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 hover:border-cyan-300 hover:shadow-neon-cyan',
  secondary:
    'border-veil-violet/60 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25 hover:border-purple-300 hover:shadow-neon-violet',
  danger:
    'border-veil-crimson/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 hover:border-rose-300 hover:shadow-neon-crimson',
  ghost:
    'border-veil-border bg-veil-surface/50 text-slate-300 hover:text-veil-text hover:border-slate-400/50',
};

const SIZE_CLASSES: Record<NeonButtonSize, string> = {
  sm: 'min-h-[34px] px-3 py-1.5 text-[11px]',
  md: 'min-h-[38px] px-3.5 py-2 text-xs',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm',
};

export function NeonButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: NeonButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-md border font-mono font-medium uppercase tracking-wider transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
