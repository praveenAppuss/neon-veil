import { useEffect } from 'react';
import { Database, RefreshCw, Server } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { ErrorState } from '../components/feedback/ErrorState';
import { LoadingState } from '../components/feedback/LoadingState';
import { GlassPanel } from '../components/ui/GlassPanel';
import { NeonButton } from '../components/ui/NeonButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { webConfig } from '../config/env';
import { checkApiHealth } from '../features/system/systemSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';

export function SystemDiagnosticsPage() {
  const dispatch = useAppDispatch();
  const { apiHealth, status, error } = useAppSelector((state) => state.system);
  const gameShell = useAppSelector((state) => state.gameShell);

  useEffect(() => {
    if (status === 'idle') {
      void dispatch(checkApiHealth());
    }
  }, [dispatch, status]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider text-veil-text">
            SYSTEM DIAGNOSTICS &amp; ARCHITECTURE
          </h1>
          <p className="mt-1 text-sm text-veil-muted">
            Live verification of frontend configuration, Phaser runtime, and FastAPI health.
          </p>
        </div>

        <NeonButton
          variant="primary"
          onClick={() => void dispatch(checkApiHealth())}
          disabled={status === 'loading'}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
          <span>Refresh Diagnostics</span>
        </NeonButton>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <GlassPanel accent="cyan" className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-veil-cyan">
              <Server className="h-4 w-4" />
              <span>Backend API Health</span>
            </div>
            <StatusBadge
              label={apiHealth ? apiHealth.status : status}
              tone={apiHealth ? 'emerald' : status === 'failed' ? 'crimson' : 'neutral'}
            />
          </div>

          {status === 'loading' ? <LoadingState label="Querying /api/v1/health..." /> : null}
          {status === 'failed' && error ? (
            <ErrorState
              title="Backend Health Unreachable"
              message={error}
              onRetry={() => void dispatch(checkApiHealth())}
            />
          ) : null}

          {apiHealth ? (
            <dl className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div>
                <dt className="text-veil-muted">Service</dt>
                <dd className="text-veil-text">{apiHealth.service}</dd>
              </div>
              <div>
                <dt className="text-veil-muted">Environment</dt>
                <dd className="text-veil-text">{apiHealth.environment}</dd>
              </div>
              <div>
                <dt className="text-veil-muted">API Version</dt>
                <dd className="text-veil-text">{apiHealth.version}</dd>
              </div>
              <div>
                <dt className="text-veil-muted">Database</dt>
                <dd className="text-veil-text">
                  {apiHealth.database.configured_dialect} ({apiHealth.database.status})
                </dd>
              </div>
            </dl>
          ) : null}
        </GlassPanel>

        <GlassPanel accent="violet" className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-veil-violet">
              <Database className="h-4 w-4" />
              <span>Client &amp; Identity</span>
            </div>
            <StatusBadge label={`v${GAME_IDENTITY.version}`} tone="violet" />
          </div>

          <dl className="grid gap-3 font-mono text-xs">
            <div>
              <dt className="text-veil-muted">Application Title</dt>
              <dd className="text-veil-text">{webConfig.appTitle}</dd>
            </div>
            <div>
              <dt className="text-veil-muted">Configured API Base URL</dt>
              <dd className="break-all text-veil-text">{webConfig.apiBaseUrl}</dd>
            </div>
            <div>
              <dt className="text-veil-muted">Last Phaser State</dt>
              <dd className="text-veil-text">
                {gameShell.engineStatus} ({gameShell.activeScene})
              </dd>
            </div>
            <div>
              <dt className="text-veil-muted">Attribution</dt>
              <dd className="text-cyan-300">{GAME_IDENTITY.developerCredit}</dd>
            </div>
          </dl>
        </GlassPanel>
      </div>
    </div>
  );
}
