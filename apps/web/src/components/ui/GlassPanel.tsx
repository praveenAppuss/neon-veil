import type { HTMLAttributes, ReactNode } from 'react';

interface GlassPanelProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  className?: string;
  accent?: 'cyan' | 'violet' | 'crimson' | 'none';
  chamfer?: boolean;
}

const ACCENT_RING: Record<NonNullable<GlassPanelProps['accent']>, string> = {
  cyan: 'border-cyan-400/25 shadow-neon-cyan',
  violet: 'border-purple-400/25 shadow-neon-violet',
  crimson: 'border-rose-500/30 shadow-neon-crimson',
  none: 'border-veil-border',
};

export function GlassPanel({
  children,
  className = '',
  accent = 'none',
  chamfer = false,
  ...rest
}: GlassPanelProps) {
  return (
    <section
      className={`${chamfer ? 'nv-chamfer-panel' : 'rounded-lg'} border bg-veil-charcoal/85 backdrop-blur-md ${ACCENT_RING[accent]} ${className}`}
      {...rest}
    >
      {children}
    </section>
  );
}
