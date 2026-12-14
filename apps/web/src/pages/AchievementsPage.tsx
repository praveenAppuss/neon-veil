import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  Gift,
  Lock,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_RARITY_META,
  GAME_IDENTITY,
  type AchievementCategory,
  type PlayerAchievementItem,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import {
  claimUnlockedAchievementRewards,
  dismissAchievementNotifications,
  loadPlayerAchievements,
  setSelectedCategory,
  setSelectedStatusFilter,
} from '../features/achievements/achievementsSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';

/**
 * Cyberpunk Achievement Matrix & Reward Center (`/achievements`).
 */
export function AchievementsPage() {
  const dispatch = useAppDispatch();
  const progression = useAppSelector((state) => state.progression);
  const {
    achievementsData,
    achievementsLoading,
    achievementsError,
    isLocalPreview,
    selectedCategory,
    selectedStatusFilter,
    claimLoading,
    claimFeedback,
    recentNotifications,
  } = useAppSelector((state) => state.achievements);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fallbackProgression = useMemo(
    () => ({
      totalXp: progression.totalXp,
      level: progression.level,
      currentLevelXp: progression.currentLevelXp,
      xpForNextLevel: progression.xpForNextLevel,
      upgradePoints: progression.upgradePoints,
      skillLevels: progression.skillLevels,
      attributes: progression.attributes,
      completedMissionIds: progression.completedMissionIds,
      currentMissionId: progression.currentMissionId,
      missionsCompletedCount: progression.missionsCompletedCount,
      totalEliminations: progression.totalEliminations,
      weaponCredits: progression.weaponCredits,
      ownedWeaponIds: progression.ownedWeaponIds,
      equippedLoadout: progression.equippedLoadout,
      weaponUpgrades: progression.weaponUpgrades,
      weaponUnlockHistory: progression.weaponUnlockHistory,
      unlockedEnvironmentIds: progression.unlockedEnvironmentIds,
      unlockedMissionIds: progression.unlockedMissionIds,
      currentEnvironmentId: progression.currentEnvironmentId,
      missionResults: progression.missionResults,
      defeatedBossIds: progression.defeatedBossIds,
    }),
    [
      progression.totalXp,
      progression.level,
      progression.currentLevelXp,
      progression.xpForNextLevel,
      progression.upgradePoints,
      progression.skillLevels,
      progression.attributes,
      progression.completedMissionIds,
      progression.currentMissionId,
      progression.missionsCompletedCount,
      progression.totalEliminations,
      progression.weaponCredits,
      progression.ownedWeaponIds,
      progression.equippedLoadout,
      progression.weaponUpgrades,
      progression.weaponUnlockHistory,
      progression.unlockedEnvironmentIds,
      progression.unlockedMissionIds,
      progression.currentEnvironmentId,
      progression.missionResults,
      progression.defeatedBossIds,
    ],
  );

  useEffect(() => {
    void dispatch(
      loadPlayerAchievements({
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        fallbackProgression,
        isAuthenticated: Boolean(progression.authUser),
      }),
    );
  }, [dispatch, selectedCategory, fallbackProgression, progression.authUser]);

  const filteredAchievements = useMemo(() => {
    const items = achievementsData?.achievements ?? [];
    if (selectedStatusFilter === 'unlocked') {
      return items.filter((item) => item.unlocked);
    }
    if (selectedStatusFilter === 'locked') {
      return items.filter((item) => !item.unlocked);
    }
    return items;
  }, [achievementsData, selectedStatusFilter]);

  const activeDetail: PlayerAchievementItem | null = useMemo(() => {
    if (filteredAchievements.length === 0) {
      return null;
    }
    return (
      filteredAchievements.find((item) => item.id === selectedId) ?? filteredAchievements[0]
    );
  }, [filteredAchievements, selectedId]);

  const unclaimedCount = useMemo(
    () =>
      (achievementsData?.achievements ?? []).filter(
        (item) => item.unlocked && item.rewardGranted === false,
      ).length,
    [achievementsData],
  );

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

          <div className="flex items-center gap-2.5">
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded border border-cyan-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-200 transition-colors hover:border-cyan-300"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Leaderboard</span>
            </Link>

            <Link
              to="/progression"
              className="inline-flex items-center gap-1.5 rounded border border-purple-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-purple-200 transition-colors hover:border-purple-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Cloud Account</span>
            </Link>
          </div>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
              {GAME_IDENTITY.shortTitle} // Service Commendations
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              ACHIEVEMENTS
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
            <span
              data-testid="achievements-mode-badge"
              className={`rounded border px-3 py-1.5 uppercase tracking-wider ${
                isLocalPreview
                  ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                  : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {isLocalPreview ? 'Local Profile Preview (Sign In to Sync)' : 'Verified Server Profile'}
            </span>

            {!isLocalPreview && unclaimedCount > 0 ? (
              <button
                type="button"
                data-testid="claim-achievement-xp-btn"
                disabled={claimLoading}
                onClick={() => {
                  audioFeedback.triggerConfirm();
                  void dispatch(claimUnlockedAchievementRewards(undefined));
                }}
                className="inline-flex items-center gap-2 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-4 py-1.5 font-bold uppercase tracking-wider text-white shadow-neon-cyan transition-all hover:border-cyan-200 disabled:opacity-50"
              >
                <Gift className="h-3.5 w-3.5 text-amber-300" />
                <span>Claim {unclaimedCount} Reward{unclaimedCount > 1 ? 's' : ''}</span>
              </button>
            ) : null}
          </div>
        </header>

        {/* Recent Notifications or Claim Feedback */}
        {recentNotifications.length > 0 || claimFeedback ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="achievement-notifications-banner"
            className="flex flex-wrap items-center justify-between gap-3 rounded border border-purple-400/50 bg-purple-950/45 px-4 py-3 font-mono text-xs text-purple-100"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-300" />
              {claimFeedback ? <span className="font-bold text-cyan-200">{claimFeedback}</span> : null}
              {recentNotifications.length > 0 ? (
                <span>
                  Recent Unlocks: {recentNotifications.map((item) => item.title).join(' • ')}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Dismiss achievement notifications"
              onClick={() => dispatch(dismissAchievementNotifications())}
              className="rounded border border-white/15 p-1 text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        {achievementsError ? (
          <div
            data-testid="achievements-error-banner"
            className="rounded border border-rose-500/55 bg-rose-950/55 px-4 py-3 font-mono text-xs text-rose-100"
          >
            {achievementsError}
          </div>
        ) : null}

        {/* Overview KPI Row */}
        <section className="grid gap-3.5 sm:grid-cols-3">
          <div className="nv-chamfer-panel border border-cyan-400/35 bg-veil-charcoal/85 p-4 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-veil-cyan">
              Commendations Unlocked
            </p>
            <p
              data-testid="achievements-unlocked-count"
              className="mt-1 font-display text-2xl font-extrabold text-white"
            >
              {achievementsData?.unlockedCount ?? 0} / {achievementsData?.totalCount ?? 0}
            </p>
          </div>

          <div className="nv-chamfer-panel border border-purple-400/35 bg-veil-charcoal/85 p-4 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300">
              Completion Rate
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {achievementsData?.completionPercent ?? 0}%
            </p>
          </div>

          <div className="nv-chamfer-panel border border-amber-400/35 bg-veil-charcoal/85 p-4 backdrop-blur-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300">
              Achievement XP Earned
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              +{achievementsData?.totalAchievementXpEarned ?? 0} XP
            </p>
          </div>
        </section>

        {/* Category & Status Filters */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded border border-white/10 bg-veil-charcoal/75 p-3 backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => dispatch(setSelectedCategory('all'))}
              className={`rounded border px-3 py-1.5 uppercase tracking-wider transition-colors ${
                selectedCategory === 'all'
                  ? 'border-cyan-300 bg-cyan-500/20 text-white'
                  : 'border-white/10 bg-veil-surface/70 text-veil-muted hover:text-white'
              }`}
            >
              All
            </button>
            {ACHIEVEMENT_CATEGORIES.map((cat: AchievementCategory) => (
              <button
                key={cat}
                type="button"
                aria-pressed={selectedCategory === cat}
                data-testid={`achv-cat-${cat}`}
                onClick={() => dispatch(setSelectedCategory(cat))}
                className={`rounded border px-3 py-1.5 uppercase tracking-wider transition-colors ${
                  selectedCategory === cat
                    ? 'border-cyan-300 bg-cyan-500/20 text-white'
                    : 'border-white/10 bg-veil-surface/70 text-veil-muted hover:text-white'
                }`}
              >
                {ACHIEVEMENT_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            {(['all', 'unlocked', 'locked'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={selectedStatusFilter === mode}
                data-testid={`achv-status-${mode}`}
                onClick={() => dispatch(setSelectedStatusFilter(mode))}
                className={`rounded border px-2.5 py-1 uppercase ${
                  selectedStatusFilter === mode
                    ? 'border-purple-400 bg-purple-500/25 text-purple-100'
                    : 'border-white/10 text-veil-muted hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </section>

        {/* Achievement Cards + Detail Inspector */}
        <div className="grid gap-5 lg:grid-cols-[1.45fr_0.9fr]">
          <section data-testid="achievements-grid" className="grid gap-3 sm:grid-cols-2">
            {achievementsLoading ? (
              <div className="col-span-full rounded border border-white/15 bg-veil-charcoal/80 p-8 text-center font-mono text-xs text-cyan-200">
                Synchronizing service commendations...
              </div>
            ) : filteredAchievements.length === 0 ? (
              <div className="col-span-full rounded border border-dashed border-white/15 bg-veil-charcoal/80 p-8 text-center font-mono text-xs text-veil-muted">
                No achievements match the selected filters.
              </div>
            ) : (
              filteredAchievements.map((item) => {
                const rarity = ACHIEVEMENT_RARITY_META[item.rarity];
                const isSelected = activeDetail?.id === item.id;
                const pct = Math.min(100, Math.round(item.progressRatio * 100));

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    data-testid={`achievement-card-${item.id}`}
                    onClick={() => setSelectedId(item.id)}
                    className={`flex flex-col justify-between rounded border p-4 text-left transition-all ${
                      isSelected
                        ? 'border-cyan-300 bg-cyan-950/30 shadow-neon-cyan'
                        : item.unlocked
                          ? `${rarity.borderClass} bg-veil-charcoal/90 hover:border-cyan-400/60`
                          : 'border-white/10 bg-veil-surface/65 opacity-85 hover:border-white/25'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                        <span className={`rounded border px-1.5 py-0.5 ${rarity.badgeClass}`}>
                          {rarity.label}
                        </span>
                        <span className="text-amber-300">+{item.xpReward} XP</span>
                      </div>

                      <div className="mt-2 flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold uppercase tracking-wider text-white">
                          {item.title}
                        </h3>
                        {item.unlocked ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                        )}
                      </div>

                      <p className="mt-1 line-clamp-2 text-xs text-slate-300">{item.description}</p>
                    </div>

                    <div className="mt-3 space-y-1 font-mono text-[10px]">
                      <div className="flex justify-between text-veil-muted">
                        <span>{ACHIEVEMENT_CATEGORY_LABELS[item.category]}</span>
                        <span className="text-cyan-200">
                          {item.progressValue} / {item.targetValue}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.unlocked
                              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                              : 'bg-gradient-to-r from-purple-500 to-cyan-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </section>

          <aside
            data-testid="achievement-detail-panel"
            className="nv-chamfer-panel flex flex-col justify-between border border-purple-400/35 bg-veil-charcoal/90 p-5 backdrop-blur-md"
          >
            {activeDetail ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-purple-300">
                    <Award className="h-4 w-4" />
                    Commendation Intel
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                      ACHIEVEMENT_RARITY_META[activeDetail.rarity].badgeClass
                    }`}
                  >
                    {ACHIEVEMENT_RARITY_META[activeDetail.rarity].label}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-extrabold uppercase tracking-[0.14em] text-white">
                    {activeDetail.title}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-veil-cyan">
                    {ACHIEVEMENT_CATEGORY_LABELS[activeDetail.category]} // {activeDetail.conditionLabel}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {activeDetail.description}
                  </p>
                </div>

                <div className="space-y-2 rounded border border-white/10 bg-veil-surface/75 p-3.5 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-veil-muted">Status</span>
                    <span className={activeDetail.unlocked ? 'text-emerald-300' : 'text-amber-300'}>
                      {activeDetail.unlocked ? 'UNLOCKED' : 'LOCKED'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-veil-muted">Progress</span>
                    <span className="text-cyan-200">
                      {activeDetail.progressValue} / {activeDetail.targetValue}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-veil-muted">XP Reward</span>
                    <span className="text-amber-300">+{activeDetail.xpReward} XP</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-veil-muted">Unlocked Timestamp</span>
                    <span className="text-slate-200">
                      {activeDetail.unlockedAt
                        ? new Date(activeDetail.unlockedAt).toLocaleString()
                        : activeDetail.unlocked
                          ? 'Local Session'
                          : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="font-mono text-xs text-veil-muted">
                Select an achievement to inspect full telemetry and rewards.
              </p>
            )}
          </aside>
        </div>
      </div>
    </GameViewportLayout>
  );
}
