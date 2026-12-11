import { useEffect } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { GlassPanel } from '../components/ui/GlassPanel';
import { NeonButton } from '../components/ui/NeonButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PhaserCanvas } from '../features/game/PhaserCanvas';
import { checkApiHealth } from '../features/system/systemSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';

export function EngineShellPage() {
  const dispatch = useAppDispatch();
  const { apiHealth, status, error } = useAppSelector((state) => state.system);

  useEffect(() => {
    if (status === 'idle') {
      void dispatch(checkApiHealth());
    }
  }, [dispatch, status]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wider text-veil-text sm:text-3xl">
            NEURAL MESH VIEWPORT
          </h1>
          <p className="mt-1 text-sm text-veil-muted">
            Core browser shell &amp; Phaser 3 initialization stage.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {apiHealth ? (
            <StatusBadge
              label={`DB: ${apiHealth.database.status}`}
              tone={apiHealth.database.connected ? 'emerald' : 'violet'}
            />
          ) : null}
          <NeonButton
            variant="secondary"
            onClick={() => void dispatch(checkApiHealth())}
            disabled={status === 'loading'}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
            <span>Ping API</span>
          </NeonButton>
        </div>
      </div>

      <GlassPanel accent="cyan" className="p-3 sm:p-4">
        <PhaserCanvas />
      </GlassPanel>

      {error ? (
        <GlassPanel accent="crimson" className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-rose-200">
            <ShieldCheck className="h-4 w-4 text-veil-crimson" />
            <span>Backend API offline or unreachable: {error}</span>
          </div>
          <NeonButton variant="danger" onClick={() => void dispatch(checkApiHealth())}>
            Retry
          </NeonButton>
        </GlassPanel>
      ) : null}
    </div>
  );
}
