import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  eyebrowTone?: 'cyan' | 'violet' | 'crimson';
  actions?: ReactNode;
}

const EYEBROW_COLOR: Record<NonNullable<PageHeaderProps['eyebrowTone']>, string> = {
  cyan: 'text-veil-cyan',
  violet: 'text-purple-300',
  crimson: 'text-rose-300',
};

/**
 * Unified cyberpunk screen header establishing consistent typography scale
 * and responsive action wrapping across desktop, tablet, and mobile viewports.
 */
export function PageHeader({
  eyebrow,
  title,
  subtitle,
  eyebrowTone = 'cyan',
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className={`font-mono text-xs uppercase tracking-[0.26em] ${EYEBROW_COLOR[eyebrowTone]}`}>
          {eyebrow}
        </p>
        <h1 className="nv-title-glow mt-1 font-display text-2xl font-extrabold uppercase tracking-[0.14em] text-white sm:text-4xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            {subtitle}
          </p>
        ) : null}
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </header>
  );
}
