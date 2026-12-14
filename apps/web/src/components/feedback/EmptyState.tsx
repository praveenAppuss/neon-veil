import type { ReactNode } from 'react';
import { Radio } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  testId?: string;
}

/**
 * Consistent cyberpunk empty-state card with accessible status semantics.
 */
export function EmptyState({ title, description, icon, action, testId }: EmptyStateProps) {
  return (
    <div
      role="status"
      data-testid={testId}
      className="flex flex-col items-center justify-center gap-2.5 rounded-lg border border-dashed border-white/15 bg-veil-surface/45 px-5 py-10 text-center font-mono"
    >
      <span className="text-cyan-300/85">
        {icon ?? <Radio className="h-6 w-6" aria-hidden="true" />}
      </span>
      <h3 className="font-display text-sm font-bold uppercase tracking-[0.16em] text-white">
        {title}
      </h3>
      <p className="max-w-md text-xs leading-relaxed text-slate-300">{description}</p>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
