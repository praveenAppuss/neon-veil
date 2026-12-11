import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { CreditsPage } from '../pages/CreditsPage';
import { EngineShellPage } from '../pages/EngineShellPage';
import { LandingPage } from '../pages/LandingPage';
import { MainMenuPage } from '../pages/MainMenuPage';
import { SystemDiagnosticsPage } from '../pages/SystemDiagnosticsPage';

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
