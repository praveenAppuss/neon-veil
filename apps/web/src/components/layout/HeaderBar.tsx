import { Activity, Cpu, Home, Radio } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { useAppSelector } from '../../hooks/storeHooks';
import { StatusBadge } from '../ui/StatusBadge';

export function HeaderBar() {
  const engineStatus = useAppSelector((state) => state.gameShell.engineStatus);
  const apiStatus = useAppSelector((state) => state.system.status);
  const apiHealth = useAppSelector((state) => state.system.apiHealth);

  const engineTone =
    engineStatus === 'ready' ? 'cyan' : engineStatus === 'error' ? 'crimson' : 'violet';

  const apiTone =
    apiStatus === 'succeeded' && apiHealth?.status === 'ok'
      ? 'emerald'
      : apiStatus === 'failed'
        ? 'crimson'
        : 'neutral';

  return (
    <header className="flex h-shell-header items-center justify-between border-b border-veil-border bg-veil-charcoal/90 px-4 backdrop-blur-md sm:px-6">
      <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-90">
        <div className="flex h-8 w-8 items-center justify-center rounded border border-cyan-400/40 bg-cyan-500/10 text-veil-cyan shadow-neon-cyan">
          <Radio className="h-4 w-4" />
        </div>
        <div>
          <p className="font-display text-sm font-bold tracking-[0.2em] text-veil-text sm:text-base">
            {GAME_IDENTITY.shortTitle}
          </p>
          <p className="font-mono text-[10px] tracking-[0.26em] text-veil-cyan">
            {GAME_IDENTITY.subtitle}
          </p>
        </div>
      </Link>

      <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-3">
        <NavLink
          to="/menu"
          className={({ isActive }) =>
            `inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              isActive
                ? 'border border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                : 'text-veil-muted hover:text-veil-text'
            }`
          }
        >
          <Home className="h-3.5 w-3.5" />
          <span>Menu</span>
        </NavLink>
        <NavLink
          to="/engine"
          end
          className={({ isActive }) =>
            `inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              isActive
                ? 'border border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                : 'text-veil-muted hover:text-veil-text'
            }`
          }
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>Engine</span>
        </NavLink>
        <NavLink
          to="/system"
          className={({ isActive }) =>
            `inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
              isActive
                ? 'border border-purple-400/40 bg-purple-500/10 text-purple-200'
                : 'text-veil-muted hover:text-veil-text'
            }`
          }
        >
          <Activity className="h-3.5 w-3.5" />
          <span>System</span>
        </NavLink>
      </nav>

      <div className="hidden items-center gap-2 md:flex">
        <StatusBadge label={`Engine: ${engineStatus}`} tone={engineTone} />
        <StatusBadge
          label={apiHealth ? 'API: online' : apiStatus === 'failed' ? 'API: offline' : 'API: idle'}
          tone={apiTone}
        />
      </div>
    </header>
  );
}
