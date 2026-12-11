import { GAME_IDENTITY } from '@neon-veil/shared';

export function FooterBar() {
  return (
    <footer className="flex h-shell-footer items-center justify-between border-t border-veil-border bg-veil-charcoal/85 px-4 font-mono text-[11px] text-veil-muted sm:px-6">
      <span>
        {GAME_IDENTITY.title} <span className="text-slate-600">//</span> v{GAME_IDENTITY.version}
      </span>
      <span className="text-slate-400">{GAME_IDENTITY.developerCredit}</span>
    </footer>
  );
}
