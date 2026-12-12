import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  Globe,
  Home,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  BOSS_CATALOG,
  ENVIRONMENT_CATALOG,
  GAME_IDENTITY,
  WEAPON_CATALOG,
  type EnvironmentId,
  type MissionCompletedPayload,
  type MissionFailedPayload,
  type WeaponId,
} from '@neon-veil/shared';

interface MissionResultOverlayProps {
  completed: MissionCompletedPayload | null;
  failed: MissionFailedPayload | null;
  agentLevel: number;
  upgradePoints: number;
  unlockedWeaponIds?: WeaponId[];
  unlockedEnvironmentIds?: EnvironmentId[];
  onContinueNextMission: (nextMissionId: string) => void;
  onReplayOrRetry: () => void;
  onOpenWorldMap?: () => void;
  onOpenArsenal?: () => void;
  onOpenSkills: () => void;
  onMainMenu: () => void;
}

/**
 * Cyberpunk mission completion and failure screens displaying objective
 * summary, enemies eliminated, XP reward breakdown, and navigation actions.
 */
export function MissionResultOverlay({
  completed,
  failed,
  agentLevel,
  upgradePoints,
  unlockedWeaponIds = [],
  unlockedEnvironmentIds = [],
  onContinueNextMission,
  onReplayOrRetry,
  onOpenWorldMap,
  onOpenArsenal,
  onOpenSkills,
  onMainMenu,
}: MissionResultOverlayProps) {
  if (!completed && !failed) {
    return null;
  }

  if (completed) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mission-complete-title"
        data-testid="mission-success-overlay"
        className="nv-screen-enter absolute inset-0 z-30 flex items-center justify-center bg-[#040811]/85 p-6 backdrop-blur-sm"
      >
        <div className="nv-chamfer-panel w-full max-w-lg border border-emerald-400/45 bg-veil-charcoal/95 p-7 shadow-neon-cyan">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.24em] text-emerald-300">
            <Trophy className="h-4 w-4 text-emerald-400" />
            <span>{GAME_IDENTITY.shortTitle} // Mission Accomplished</span>
          </div>

          <h2
            id="mission-complete-title"
            className="mt-2 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white"
          >
            MISSION COMPLETED
          </h2>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-cyan-300">
            {completed.missionTitle}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 font-mono text-xs">
            <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
              <p className="text-[10px] uppercase tracking-wider text-veil-muted">Objectives</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {completed.objectivesCompleted} / {completed.totalObjectives}
              </p>
            </div>
            <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
              <p className="text-[10px] uppercase tracking-wider text-veil-muted">
                Enemies Eliminated
              </p>
              <p className="mt-1 text-sm font-bold text-cyan-200">
                {completed.rewards.enemiesEliminated}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2 rounded border border-purple-400/25 bg-veil-surface/70 p-4 font-mono text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Base Mission Reward</span>
              <span>+{completed.rewards.baseMissionXp} XP</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Combat Eliminations</span>
              <span>+{completed.rewards.eliminationXp} XP</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Wave Survival Bonus</span>
              <span>+{completed.rewards.waveBonusXp} XP</span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-purple-200">
              <span>Total Earned XP</span>
              <span data-testid="mission-earned-xp">+{completed.rewards.totalXpEarned} XP</span>
            </div>
            <div className="flex justify-between text-[11px] text-cyan-300">
              <span>Agent Progression</span>
              <span>
                LVL {agentLevel} // {completed.totalPlayerXp} Total XP ({upgradePoints} PT)
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-amber-300">
              <span>Weapon Credits Earned</span>
              <span>
                +{completed.weaponCreditsEarned ?? 90 + completed.rewards.enemiesEliminated * 15} CR
              </span>
            </div>
          </div>

          {completed.bossDefeatedId && BOSS_CATALOG[completed.bossDefeatedId] ? (
            <div
              data-testid="mission-boss-defeat-banner"
              className="mt-3 flex items-center justify-between gap-2 rounded border border-rose-400/50 bg-rose-950/45 px-4 py-2.5 font-mono text-xs text-rose-100"
            >
              <span>
                <span className="font-bold uppercase tracking-wider text-rose-300">
                  Boss Neutralized:{' '}
                </span>
                {BOSS_CATALOG[completed.bossDefeatedId].name} (
                {BOSS_CATALOG[completed.bossDefeatedId].codename})
              </span>
              <span className="shrink-0 font-bold text-amber-300">
                +{BOSS_CATALOG[completed.bossDefeatedId].creditsBonus} CR Bounty
              </span>
            </div>
          ) : null}

          {unlockedWeaponIds.length > 0 ? (
            <div
              data-testid="mission-weapon-unlock-banner"
              className="mt-3 rounded border border-cyan-400/45 bg-cyan-950/45 px-4 py-2.5 font-mono text-xs text-cyan-100"
            >
              <span className="font-bold uppercase tracking-wider text-cyan-300">
                Arsenal Unlocked:{' '}
              </span>
              {unlockedWeaponIds.map((id) => WEAPON_CATALOG[id].name).join(', ')}
            </div>
          ) : null}

          {unlockedEnvironmentIds.length > 0 ? (
            <div
              data-testid="mission-environment-unlock-banner"
              className="mt-2.5 rounded border border-purple-400/45 bg-purple-950/45 px-4 py-2.5 font-mono text-xs text-purple-100"
            >
              <span className="font-bold uppercase tracking-wider text-purple-300">
                New Sector Unlocked:{' '}
              </span>
              {unlockedEnvironmentIds.map((id) => ENVIRONMENT_CATALOG[id].name).join(', ')}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            {completed.nextMissionId ? (
              <button
                type="button"
                onClick={() => onContinueNextMission(completed.nextMissionId!)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.16em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4 text-veil-cyan" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onReplayOrRetry}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-4 py-3 font-display text-sm font-bold uppercase tracking-[0.16em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4 text-veil-cyan" />
              </button>
            )}

            {onOpenWorldMap ? (
              <button
                type="button"
                onClick={onOpenWorldMap}
                className="inline-flex items-center justify-center gap-2 rounded border border-emerald-400/50 bg-emerald-500/15 px-4 py-3 font-mono text-xs uppercase tracking-wider text-emerald-200 transition-all hover:border-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>World Map</span>
              </button>
            ) : null}

            {onOpenArsenal ? (
              <button
                type="button"
                onClick={onOpenArsenal}
                className="inline-flex items-center justify-center gap-2 rounded border border-cyan-400/50 bg-cyan-500/15 px-4 py-3 font-mono text-xs uppercase tracking-wider text-cyan-200 transition-all hover:border-cyan-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Arsenal</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onOpenSkills}
              className="inline-flex items-center justify-center gap-2 rounded border border-purple-400/50 bg-purple-500/15 px-4 py-3 font-mono text-xs uppercase tracking-wider text-purple-200 transition-all hover:border-purple-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Skill Tree</span>
            </button>

            <button
              type="button"
              onClick={onReplayOrRetry}
              className="inline-flex items-center justify-center gap-2 rounded border border-white/20 bg-veil-surface/80 px-4 py-3 font-mono text-xs uppercase tracking-wider text-slate-200 transition-all hover:border-cyan-400/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="inline-flex items-center justify-center gap-2 rounded border border-white/15 bg-veil-surface/80 px-4 py-3 font-mono text-xs uppercase tracking-wider text-slate-200 transition-all hover:border-white/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Main Menu</span>
            </button>
          </div>

          <p className="mt-4 text-center font-mono text-[10px] text-veil-muted">
            {GAME_IDENTITY.developerCredit}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-failed-title"
      data-testid="mission-failure-overlay"
      className="nv-screen-enter absolute inset-0 z-30 flex items-center justify-center bg-[#08030A]/85 p-6 backdrop-blur-sm"
    >
      <div className="nv-chamfer-panel w-full max-w-md border border-rose-500/55 bg-veil-charcoal/95 p-7 shadow-neon-crimson">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.24em] text-rose-300">
          <Skull className="h-4 w-4 text-veil-crimson" />
          <span>{GAME_IDENTITY.shortTitle} // Operation Terminated</span>
        </div>

        <h2
          id="mission-failed-title"
          className="mt-2 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white"
        >
          MISSION FAILED
        </h2>
        <p className="mt-1 font-mono text-xs uppercase tracking-wider text-rose-300">
          {failed!.missionTitle}
        </p>

        <div className="mt-5 space-y-2.5 rounded border border-rose-500/25 bg-veil-surface/75 p-4 font-mono text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-veil-muted">Failure Reason</span>
            <span data-testid="mission-failure-reason" className="text-right font-semibold text-rose-200">
              {failed!.reason}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-veil-muted">Objectives</span>
            <span className="text-slate-200">
              {failed!.objectivesCompleted} / {failed!.totalObjectives}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-veil-muted">Hostiles Neutralized</span>
            <span className="text-cyan-200">{failed!.enemiesEliminated}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onReplayOrRetry}
            className="inline-flex items-center justify-center gap-2.5 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/20 px-5 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RotateCcw className="h-4 w-4 text-veil-cyan" />
            <span>Retry</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex items-center justify-center gap-2.5 rounded border border-white/15 bg-veil-surface/80 px-5 py-3 font-mono text-xs uppercase tracking-[0.18em] text-slate-200 transition-all hover:border-purple-400/50 hover:text-purple-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          >
            <Home className="h-4 w-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
