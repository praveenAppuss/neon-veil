import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { EngineShellPage } from '../pages/EngineShellPage';
import { SystemDiagnosticsPage } from '../pages/SystemDiagnosticsPage';

function RootLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <EngineShellPage /> },
      { path: 'system', element: <SystemDiagnosticsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
