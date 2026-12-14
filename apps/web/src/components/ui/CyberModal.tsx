import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface CyberModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: ReactNode;
  testId?: string;
}

/**
 * Accessible cyberpunk dialog container supporting Escape dismissal and
 * automatic focus placement on mount.
 */
export function CyberModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  testId,
}: CyberModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const target = dialogRef.current;
    const focusable = target?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={testId}
      className="nv-screen-enter fixed inset-0 z-50 flex items-center justify-center bg-[#04060B]/80 p-4 backdrop-blur-sm sm:p-6"
    >
      <div
        ref={dialogRef}
        className="nv-chamfer-panel w-full max-w-lg border border-cyan-400/40 bg-veil-charcoal/95 p-5 shadow-neon-cyan sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            {subtitle ? (
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-veil-cyan">
                {subtitle}
              </p>
            ) : null}
            <h2
              id={titleId}
              className="mt-1 font-display text-2xl font-extrabold uppercase tracking-[0.14em] text-white"
            >
              {title}
            </h2>
          </div>

          {onClose ? (
            <button
              type="button"
              aria-label="Close modal"
              onClick={onClose}
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-white/15 bg-veil-surface/80 text-slate-300 transition-colors hover:border-cyan-300 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
