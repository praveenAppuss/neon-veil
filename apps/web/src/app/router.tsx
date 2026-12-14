import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { AchievementsPage } from '../pages/AchievementsPage';
import { ArsenalPage } from '../pages/ArsenalPage';
import { CreditsPage } from '../pages/CreditsPage';
import { EngineShellPage } from '../pages/EngineShellPage';
import { IntroPage } from '../pages/IntroPage';
import { LandingPage } from '../pages/LandingPage';
import { LeaderboardPage } from '../pages/LeaderboardPage';
import { MainMenuPage } from '../pages/MainMenuPage';
import { MultiplayerLobbyPage } from '../pages/MultiplayerLobbyPage';
import { PlayPage } from '../pages/PlayPage';
import { ProgressionPage } from '../pages/ProgressionPage';
import { SettingsPage } from '../pages/SettingsPage';
import { SystemDiagnosticsPage } from '../pages/SystemDiagnosticsPage';
import { WorldMapPage } from '../pages/WorldMapPage';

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
    element: <IntroPage />,
  },
  {
    path: '/play',
    element: <PlayPage />,
  },
  {
    path: '/arsenal',
    element: <ArsenalPage />,
  },
  {
    path: '/world',
    element: <WorldMapPage />,
  },
  {
    path: '/multiplayer',
    element: <MultiplayerLobbyPage />,
  },
  {
    path: '/achievements',
    element: <AchievementsPage />,
  },
  {
    path: '/leaderboard',
    element: <LeaderboardPage />,
  },
  {
    path: '/progression',
    element: <ProgressionPage />,
  },
  {
    path: '/settings',
    element: <SettingsPage />,
  },
  {
    path: '/credits',
    element: <CreditsPage />,
  },
  {
    path: '/engine',
    element: <DiagnosticsShellLayout />,
    children: [{ index: true, element: <EngineShellPage /> }],
  },
  {
    path: '/system',
    element: <DiagnosticsShellLayout />,
    children: [{ index: true, element: <SystemDiagnosticsPage /> }],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
