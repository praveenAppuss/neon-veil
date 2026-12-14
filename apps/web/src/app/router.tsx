import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { LoadingState } from '../components/feedback/LoadingState';
import { AppShell } from '../components/layout/AppShell';
import { LandingPage } from '../pages/LandingPage';
import { MainMenuPage } from '../pages/MainMenuPage';

const AchievementsPage = lazy(() =>
  import('../pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })),
);
const AdminSecurityPage = lazy(() =>
  import('../pages/AdminSecurityPage').then((m) => ({ default: m.AdminSecurityPage })),
);
const ArsenalPage = lazy(() =>
  import('../pages/ArsenalPage').then((m) => ({ default: m.ArsenalPage })),
);
const CreditsPage = lazy(() =>
  import('../pages/CreditsPage').then((m) => ({ default: m.CreditsPage })),
);
const EngineShellPage = lazy(() =>
  import('../pages/EngineShellPage').then((m) => ({ default: m.EngineShellPage })),
);
const IntroPage = lazy(() =>
  import('../pages/IntroPage').then((m) => ({ default: m.IntroPage })),
);
const LeaderboardPage = lazy(() =>
  import('../pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
);
const MultiplayerLobbyPage = lazy(() =>
  import('../pages/MultiplayerLobbyPage').then((m) => ({ default: m.MultiplayerLobbyPage })),
);
const PlayPage = lazy(() =>
  import('../pages/PlayPage').then((m) => ({ default: m.PlayPage })),
);
const ProgressionPage = lazy(() =>
  import('../pages/ProgressionPage').then((m) => ({ default: m.ProgressionPage })),
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const SystemDiagnosticsPage = lazy(() =>
  import('../pages/SystemDiagnosticsPage').then((m) => ({ default: m.SystemDiagnosticsPage })),
);
const WorldMapPage = lazy(() =>
  import('../pages/WorldMapPage').then((m) => ({ default: m.WorldMapPage })),
);

function LazyRoute({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-veil-obsidian p-6">
          <LoadingState label="Synchronizing neural interface module..." />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function DiagnosticsShellLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/menu',
    element: <MainMenuPage />,
  },
  {
    path: '/intro',
    element: (
      <LazyRoute>
        <IntroPage />
      </LazyRoute>
    ),
  },
  {
    path: '/play',
    element: (
      <LazyRoute>
        <PlayPage />
      </LazyRoute>
    ),
  },
  {
    path: '/arsenal',
    element: (
      <LazyRoute>
        <ArsenalPage />
      </LazyRoute>
    ),
  },
  {
    path: '/world',
    element: (
      <LazyRoute>
        <WorldMapPage />
      </LazyRoute>
    ),
  },
  {
    path: '/multiplayer',
    element: (
      <LazyRoute>
        <MultiplayerLobbyPage />
      </LazyRoute>
    ),
  },
  {
    path: '/achievements',
    element: (
      <LazyRoute>
        <AchievementsPage />
      </LazyRoute>
    ),
  },
  {
    path: '/admin/security',
    element: (
      <LazyRoute>
        <AdminSecurityPage />
      </LazyRoute>
    ),
  },
  {
    path: '/leaderboard',
    element: (
      <LazyRoute>
        <LeaderboardPage />
      </LazyRoute>
    ),
  },
  {
    path: '/progression',
    element: (
      <LazyRoute>
        <ProgressionPage />
      </LazyRoute>
    ),
  },
  {
    path: '/settings',
    element: (
      <LazyRoute>
        <SettingsPage />
      </LazyRoute>
    ),
  },
  {
    path: '/credits',
    element: (
      <LazyRoute>
        <CreditsPage />
      </LazyRoute>
    ),
  },
  {
    path: '/engine',
    element: <DiagnosticsShellLayout />,
    children: [
      {
        index: true,
        element: (
          <LazyRoute>
            <EngineShellPage />
          </LazyRoute>
        ),
      },
    ],
  },
  {
    path: '/system',
    element: <DiagnosticsShellLayout />,
    children: [
      {
        index: true,
        element: (
          <LazyRoute>
            <SystemDiagnosticsPage />
          </LazyRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
