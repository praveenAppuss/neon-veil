import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  Crosshair,
  Globe,
  LogIn,
  LogOut,
  Play,
  Shield,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GAME_IDENTITY, SKILL_CATALOG, SKILL_IDS, type SkillId } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { NeonButton } from '../components/ui/NeonButton';
import { SkillTree } from '../features/progression/SkillTree';
import {
  loginAndSyncProgression,
  logoutAccount,
  purchaseSkillUpgrade,
  registerAndSyncProgression,
} from '../features/progression/progressionSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Player Profile, Live Attributes, Interactive Skill Tree, and optional
 * JWT Cloud Account Sync Dashboard (`/progression`).
 */
export function ProgressionPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const progression = useAppSelector((state) => state.progression);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authValidationError, setAuthValidationError] = useState<string | null>(null);

  const xpRatio =
    progression.xpForNextLevel > 0
      ? Math.min(100, (progression.currentLevelXp / progression.xpForNextLevel) * 100)
      : 0;

  const unlockedSkills = SKILL_IDS.filter((id) => (progression.skillLevels[id] ?? 0) > 0);

  const handleAuthSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      setAuthValidationError('Username must be at least 3 characters.');
      return;
    }
    if (authMode === 'register' && (!email.includes('@') || email.trim().length < 5)) {
      setAuthValidationError('Provide a valid email address for account registration.');
      return;
    }
    if (password.length < 6) {
      setAuthValidationError('Password must contain at least 6 characters.');
      return;
    }
    setAuthValidationError(null);
    if (authMode === 'login') {
      void dispatch(loginAndSyncProgression({ username: cleanUser, password }));
    } else {
      void dispatch(registerAndSyncProgression({ username: cleanUser, email: email.trim(), password }));
    }
  };

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-veil-muted transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Main Menu</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/world"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-emerald-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-emerald-200 transition-colors hover:border-emerald-300"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>World Map</span>
            </Link>

            <Link
              to="/arsenal"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-cyan-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-200 transition-colors hover:border-cyan-300"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Arsenal</span>
            </Link>

            <NeonButton
              variant="primary"
              onClick={() => {
                audioFeedback.triggerConfirm();
                navigate('/play');
              }}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Deploy Mission</span>
            </NeonButton>
          </div>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-6 py-4">
        {/* Top Profile & Stats Overview */}
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 p-6 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-veil-cyan">
                  {GAME_IDENTITY.shortTitle} // Agent Profile
                </p>
                <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.14em] text-white">
                  KAELEN VOSS
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded border border-cyan-400/40 bg-cyan-500/15 px-4 py-2 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                    Level
                  </p>
                  <p
                    data-testid="profile-level"
                    className="font-display text-2xl font-extrabold text-white"
                  >
                    {progression.level}
                  </p>
                </div>
                <div className="rounded border border-purple-400/40 bg-purple-500/15 px-4 py-2 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-purple-300">
                    Points
                  </p>
                  <p
                    data-testid="profile-upgrade-points"
                    className="font-display text-2xl font-extrabold text-white"
                  >
                    {progression.upgradePoints}
                  </p>
                </div>
              </div>
            </div>

            {/* Progressive XP Bar */}
            <div className="mt-5 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-slate-300">Level XP Progress</span>
                <span data-testid="profile-xp-progress" className="text-cyan-200">
                  {progression.currentLevelXp} / {progression.xpForNextLevel} XP (Total:{' '}
                  {progression.totalXp})
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-500 transition-all duration-300"
                  style={{ width: `${xpRatio}%` }}
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-3">
              <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">Missions</p>
                <p
                  data-testid="profile-missions-completed"
                  className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-300"
                >
                  <Award className="h-4 w-4" />
                  {progression.missionsCompletedCount}
                </p>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">Eliminations</p>
                <p
                  data-testid="profile-eliminations"
                  className="mt-1 flex items-center gap-1.5 text-sm font-bold text-cyan-200"
                >
                  <Target className="h-4 w-4" />
                  {progression.totalEliminations}
                </p>
              </div>
              <div className="col-span-2 rounded border border-white/10 bg-veil-surface/75 p-3 sm:col-span-1">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">
                  Active Skills
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-purple-200">
                  <Sparkles className="h-4 w-4" />
                  {unlockedSkills.length} / {SKILL_IDS.length}
                </p>
              </div>
            </div>
          </section>

          {/* Computed Player Attributes & Unlocked Skills */}
          <section className="rounded-lg border border-purple-400/25 bg-veil-charcoal/85 p-6 backdrop-blur-md">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-purple-300">
              <Shield className="h-4 w-4" />
              <span>Combat &amp; Chassis Attributes</span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Max Integrity</dt>
                <dd data-testid="stat-max-health" className="mt-0.5 text-sm font-bold text-cyan-200">
                  {progression.attributes.maxHealth} HP
                </dd>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Weapon Damage</dt>
                <dd data-testid="stat-damage-mult" className="mt-0.5 text-sm font-bold text-purple-200">
                  {Math.round(progression.attributes.damageMultiplier * 100)}%
                </dd>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Move Speed</dt>
                <dd data-testid="stat-speed-mult" className="mt-0.5 text-sm font-bold text-cyan-200">
                  {Math.round(progression.attributes.moveSpeedMultiplier * 100)}%
                </dd>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Reload Time</dt>
                <dd data-testid="stat-reload-mult" className="mt-0.5 text-sm font-bold text-cyan-200">
                  {Math.round(progression.attributes.reloadDurationMultiplier * 100)}%
                </dd>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Critical Chance</dt>
                <dd data-testid="stat-crit-chance" className="mt-0.5 text-sm font-bold text-amber-300">
                  {Math.round(progression.attributes.critChance * 100)}%
                </dd>
              </div>
              <div className="rounded border border-white/10 bg-veil-surface/70 p-2.5">
                <dt className="text-[10px] text-veil-muted">Armor Mitigation</dt>
                <dd data-testid="stat-armor" className="mt-0.5 text-sm font-bold text-emerald-300">
                  {Math.round(progression.attributes.armorReduction * 100)}%
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-veil-muted">
                Unlocked Modules
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {unlockedSkills.length > 0 ? (
                  unlockedSkills.map((id) => (
                    <span
                      key={id}
                      className="rounded border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200"
                    >
                      {SKILL_CATALOG[id].name} R{progression.skillLevels[id]}
                    </span>
                  ))
                ) : (
                  <span className="font-mono text-[11px] text-slate-400">
                    Earn XP in missions to unlock skill upgrades.
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Interactive Skill Tree */}
        <SkillTree
          skillLevels={progression.skillLevels}
          upgradePoints={progression.upgradePoints}
          lastUpgradedSkillId={progression.lastUpgradedSkillId}
          upgradeError={progression.upgradeError}
          onPurchaseSkill={(skillId: SkillId) => void dispatch(purchaseSkillUpgrade(skillId))}
        />

        {/* Optional Cloud Account Sync Panel */}
        <section className="rounded-lg border border-white/10 bg-veil-charcoal/80 p-5 backdrop-blur-md">
          {progression.authUser ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <UserCheck className="h-5 w-5 text-emerald-400" />
                <div className="font-mono text-xs">
                  <p className="text-emerald-300">
                    Cloud Sync Active: {progression.authUser.username}
                  </p>
                  <p className="text-veil-muted">
                    XP, level, and skill upgrades persist to FastAPI + PostgreSQL.
                  </p>
                </div>
              </div>
              <NeonButton variant="ghost" onClick={() => dispatch(logoutAccount())}>
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </NeonButton>
            </div>
          ) : (
            <div className="grid items-center gap-4 lg:grid-cols-[1fr_1.4fr]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-veil-cyan">
                  Cloud Sync // Optional Account Link
                </p>
                <p className="mt-1 text-xs text-veil-muted">
                  Sign in or register with the FastAPI backend to store and restore XP, levels,
                  and skill upgrades across sessions. Local non-sensitive progress stays active
                  offline.
                </p>
              </div>

              <form onSubmit={handleAuthSubmit} noValidate className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  required
                  aria-label="Username"
                  aria-invalid={Boolean(authValidationError && username.trim().length < 3)}
                  placeholder="Username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setAuthValidationError(null);
                  }}
                  className="min-h-[38px] min-w-[130px] flex-1 rounded border border-white/15 bg-veil-obsidian/80 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                {authMode === 'register' ? (
                  <input
                    type="email"
                    required
                    aria-label="Email"
                    aria-invalid={Boolean(authValidationError && !email.includes('@'))}
                    placeholder="Email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setAuthValidationError(null);
                    }}
                    className="min-h-[38px] min-w-[150px] flex-1 rounded border border-white/15 bg-veil-obsidian/80 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                  />
                ) : null}
                <input
                  type="password"
                  required
                  aria-label="Password"
                  aria-invalid={Boolean(authValidationError && password.length < 6)}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setAuthValidationError(null);
                  }}
                  className="min-h-[38px] min-w-[130px] flex-1 rounded border border-white/15 bg-veil-obsidian/80 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <NeonButton
                  type="submit"
                  variant="secondary"
                  disabled={progression.authStatus === 'loading'}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{authMode === 'login' ? 'Sign In' : 'Register'}</span>
                </NeonButton>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setAuthValidationError(null);
                  }}
                  className="font-mono text-[11px] text-cyan-300 underline-offset-2 hover:underline"
                >
                  {authMode === 'login' ? 'Create Account' : 'Use Sign In'}
                </button>
              </form>
              {authValidationError || progression.authError ? (
                <p
                  role="alert"
                  data-testid="progression-auth-error"
                  className="font-mono text-xs text-rose-300 lg:col-span-2"
                >
                  {authValidationError ?? progression.authError}
                </p>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </GameViewportLayout>
  );
}
