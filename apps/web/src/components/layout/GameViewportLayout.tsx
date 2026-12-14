import { useEffect, type ReactNode } from 'react';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { useAppSelector } from '../../hooks/storeHooks';
import { audioFeedback } from '../../services/audioFeedback';
import { CyberpunkBackdrop } from './CyberpunkBackdrop';

interface GameViewportLayoutProps {
  children: ReactNode;
  topSlot?: ReactNode;
}

function RouterAudioSync() {
  const location = useLocation();
  useEffect(() => {
    audioFeedback.syncRouteMusic(location.pathname);
  }, [location.pathname]);
  return null;
}

/**
 * Full-bleed atmospheric viewport layout for the Landing Page, Main Menu,
 * Story Intro, Arsenal, World Map, Progression, Settings, and Credits screens.
 */
export function GameViewportLayout({ children, topSlot }: GameViewportLayoutProps) {
  const settings = useAppSelector((state) => state.settings);
  const inRouter = useInRouterContext();

  useEffect(() => {
    audioFeedback.syncSettings(settings);
  }, [settings]);

  return (
    <div
      data-reduced-motion={settings.reducedMotion ? 'true' : 'false'}
      className="relative flex min-h-screen flex-col overflow-x-clip bg-veil-obsidian text-veil-text"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:border focus:border-cyan-300 focus:bg-veil-charcoal focus:px-3.5 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-wider focus:text-cyan-200 focus:shadow-neon-cyan"
      >
        Skip to content
      </a>
      {inRouter ? <RouterAudioSync /> : null}
      <CyberpunkBackdrop />

      <div className="relative z-10 flex min-h-screen flex-col">
        {topSlot ? (
          <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 pt-4 sm:px-6 md:px-8">
            {topSlot}
          </header>
        ) : null}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-5 outline-none sm:px-6 sm:py-7 md:px-8"
        >
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3.5 font-mono text-[11px] tracking-wider text-veil-muted sm:px-6 md:px-8">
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
