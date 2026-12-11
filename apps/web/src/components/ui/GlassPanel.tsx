import type { ReactNode } from 'react';

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  accent?: 'cyan' | 'violet' | 'crimson' | 'none';
}

const ACCENT_RING: Record<NonNullable<GlassPanelProps['accent']>, string> = {
  cyan: 'border-cyan-400/25 shadow-neon-cyan',
  violet: 'border-purple-400/25 shadow-neon-violet',
  crimson: 'border-rose-500/30 shadow-neon-crimson',
  none: 'border-veil-border',
};

export function GlassPanel({ children, className = '', accent = 'none' }: GlassPanelProps) {
  return (
    <section
      className={`rounded-lg border bg-veil-charcoal/85 backdrop-blur-md ${ACCENT_RING[accent]} ${className}`}
    >
      {children}
    </section>
  );
}
