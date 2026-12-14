import { useEffect } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Cpu,
  Crosshair,
  Globe,
  Play,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  DEFAULT_MISSION_ID,
  ENVIRONMENT_CATALOG,
  GAME_IDENTITY,
  WEAPON_IDS,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { MenuOptionButton } from '../features/menu/MenuOptionButton';
import {
  hydrateProgressionFromApi,
  setActiveMissionId,
} from '../features/progression/progressionSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';

/**
 * Primary cyberpunk game menu featuring NEW GAME, CONTINUE (enabled once
 * mission progression exists), SETTINGS, and CREDITS.
 */
export function MainMenuPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const progression = useAppSelector((state) => state.progression);

  useEffect(() => {
    if (progression.authUser && progression.syncStatus === 'idle') {
      void dispatch(hydrateProgressionFromApi());
    }
  }, [dispatch, progression.authUser, progression.syncStatus]);

  const hasSavedProgression =
    progression.completedMissionIds.length > 0 || progression.totalXp > 0;

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Title Screen</span>
          </Link>

          <Link
            to="/engine"
            className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-purple-400/40 hover:text-purple-200"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>Phaser Shell</span>
          </Link>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <div className="space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-veil-cyan">
            Neural Link Ready // Select Protocol
          </p>
          <h1 className="nv-title-glow font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-5xl lg:text-6xl">
            {GAME_IDENTITY.shortTitle}
          </h1>
          <p className="font-mono text-sm uppercase tracking-[0.34em] text-purple-300">
            {GAME_IDENTITY.subtitle}
          </p>
          <p className="max-w-md text-sm leading-relaxed text-veil-muted">
            Prepare your neural rig before entering Aethelgard-9. Audio and visual preferences can
            be tuned in Settings, or deploy into The Forgotten District.
          </p>

          <div className="hidden rounded border border-white/10 bg-veil-charcoal/65 p-4 backdrop-blur-sm lg:block">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-veil-muted">
              System Status
            </p>
            <div className="mt-2 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-300">Agent Progression</span>
              <span className={hasSavedProgression ? 'text-emerald-300' : 'text-veil-muted'}>
                {hasSavedProgression
                  ? `LVL ${progression.level} (${progression.totalXp} XP)`
                  : 'No Mission Save'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-300">Active Sector</span>
              <span className="text-cyan-300">
                {ENVIRONMENT_CATALOG[progression.currentEnvironmentId ?? 'neon_city'].name}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-300">Arsenal Armory</span>
              <span className="text-purple-300">
                {progression.ownedWeaponIds.length}/{WEAPON_IDS.length} Weapons ({progression.weaponCredits} CR)
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-300">Phaser Engine</span>
              <span className="text-cyan-300">Standby Ready</span>
            </div>
          </div>
        </div>

        <nav aria-label="Main game menu" className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:flex lg:flex-col lg:gap-3.5">
          <MenuOptionButton
            indexLabel="01"
            label="NEW GAME"
            description="Initialize a fresh run and view the world briefing."
            icon={<Play className="h-4 w-4" />}
            accent="cyan"
            onClick={() => {
              dispatch(setActiveMissionId(DEFAULT_MISSION_ID));
              navigate('/intro');
            }}
          />

          <MenuOptionButton
            indexLabel="02"
            label="CONTINUE"
            description={
              hasSavedProgression
                ? `Resume saved progression (LVL ${progression.level} • ${progression.totalXp} XP).`
                : 'Resume saved progression (complete a mission to unlock save).'
            }
            icon={<RotateCcw className="h-4 w-4" />}
            disabled={!hasSavedProgression}
            disabledBadge={!hasSavedProgression ? 'No Save Yet' : undefined}
            accent="cyan"
            onClick={() => navigate('/play')}
          />

          <MenuOptionButton
            indexLabel="03"
            label="PROGRESSION"
            description={
              progression.upgradePoints > 0
                ? `Skill Tree & Agent Profile (${progression.upgradePoints} upgrade point${progression.upgradePoints > 1 ? 's' : ''} ready).`
                : 'Inspect agent stats, XP level, cloud sync, and Skill Tree.'
            }
            icon={<Sparkles className="h-4 w-4" />}
            accent="violet"
            onClick={() => navigate('/progression')}
          />

          <MenuOptionButton
            indexLabel="04"
            label="ARSENAL"
            description={`Manage loadout slots 1–3, rarities, and upgrades (${progression.weaponCredits} CR).`}
            icon={<Crosshair className="h-4 w-4" />}
            accent="cyan"
            onClick={() => navigate('/arsenal')}
          />

          <MenuOptionButton
            indexLabel="05"
            label="WORLD MAP"
            description={`Explore ${progression.unlockedEnvironmentIds?.length ?? 1}/5 sectors and deploy or replay missions.`}
            icon={<Globe className="h-4 w-4" />}
            accent="violet"
            onClick={() => navigate('/world')}
          />

          <MenuOptionButton
            indexLabel="06"
            label="MULTIPLAYER"
            description="Squad relay, matchmaking, and real-time lobby uplink."
            icon={<Users className="h-4 w-4" />}
            accent="cyan"
            onClick={() => navigate('/multiplayer')}
          />

          <MenuOptionButton
            indexLabel="07"
            label="ACHIEVEMENTS"
            description="Service commendations, combat milestones, and XP bounties."
            icon={<Trophy className="h-4 w-4" />}
            accent="violet"
            onClick={() => navigate('/achievements')}
          />

          <MenuOptionButton
            indexLabel="08"
            label="LEADERBOARD"
            description="Global rankings across levels, XP, bosses, and missions."
            icon={<BarChart3 className="h-4 w-4" />}
            accent="cyan"
            onClick={() => navigate('/leaderboard')}
          />

          <MenuOptionButton
            indexLabel="09"
            label="SETTINGS"
            description="Adjust audio channels, display mode, and graphics quality."
            icon={<Sliders className="h-4 w-4" />}
            accent="violet"
            onClick={() => navigate('/settings')}
          />

          <MenuOptionButton
            indexLabel="10"
            label="CREDITS"
            description="View project attribution, developer credit, and stack."
            icon={<Award className="h-4 w-4" />}
            accent="cyan"
            onClick={() => navigate('/credits')}
          />

          {progression.authUser?.role === 'admin' ? (
            <MenuOptionButton
              indexLabel="SEC"
              label="SECURITY MODERATION"
              description="Restricted anti-cheat telemetry and moderation command."
              icon={<ShieldAlert className="h-4 w-4" />}
              accent="violet"
              onClick={() => navigate('/admin/security')}
            />
          ) : null}
        </nav>
      </div>
    </GameViewportLayout>
  );
}
