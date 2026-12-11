import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Synchronizing signal...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 rounded-md border border-cyan-400/20 bg-veil-surface/70 px-4 py-3 font-mono text-xs text-cyan-300"
    >
      <Loader2 className="h-4 w-4 animate-spin text-veil-cyan" />
      <span>{label}</span>
    </div>
  );
}
