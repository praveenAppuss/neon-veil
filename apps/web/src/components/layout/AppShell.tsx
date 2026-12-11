import type { ReactNode } from 'react';
import { FooterBar } from './FooterBar';
import { HeaderBar } from './HeaderBar';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="nv-grid-backdrop relative flex min-h-screen flex-col overflow-x-hidden bg-veil-obsidian text-veil-text">
      <div className="nv-scanline-overlay fixed inset-0 z-10 opacity-30" aria-hidden="true" />
      <div className="relative z-20 flex min-h-screen flex-col">
        <HeaderBar />
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 sm:p-6">
          {children}
        </main>
        <FooterBar />
      </div>
    </div>
  );
}
