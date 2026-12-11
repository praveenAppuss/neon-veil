import { AlertTriangle } from 'lucide-react';
import { NeonButton } from '../ui/NeonButton';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Signal Interrupted',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-md border border-rose-500/35 bg-rose-950/20 p-4 text-rose-200"
    >
      <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-rose-300">
        <AlertTriangle className="h-4 w-4 text-veil-crimson" />
        <span>{title}</span>
      </div>
      <p className="text-sm text-rose-100/85">{message}</p>
      {onRetry ? (
        <div>
          <NeonButton variant="danger" onClick={onRetry}>
            Retry Link
          </NeonButton>
        </div>
      ) : null}
    </div>
  );
}
