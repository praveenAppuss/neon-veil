import type { ReactNode } from 'react';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { CyberpunkBackdrop } from './CyberpunkBackdrop';

interface GameViewportLayoutProps {
  children: ReactNode;
  topSlot?: ReactNode;
}

/**
 * Full-bleed atmospheric viewport layout for the Landing Page, Main Menu,
 * Story Intro, Settings, and Credits screens.
 */
export function GameViewportLayout({ children, topSlot }: GameViewportLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-veil-obsidian text-veil-text">
      <CyberpunkBackdrop />

      <div className="relative z-10 flex min-h-screen flex-col">
        {topSlot ? (
          <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-5 sm:px-8">
            {topSlot}
          </header>
        ) : null}

        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 py-8 sm:px-8">
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 font-mono text-[11px] tracking-wider text-veil-muted sm:px-8">
          <span>
            {GAME_IDENTITY.title} <span className="text-slate-600">//</span> BUILD{' '}
            {GAME_IDENTITY.version}
          </span>
          <span className="text-slate-300">{GAME_IDENTITY.developerCredit}</span>
        </footer>
      </div>
    </div>
  );
}
