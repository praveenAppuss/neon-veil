import { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  GAME_IDENTITY,
  LEADERBOARD_CATEGORIES,
  LEADERBOARD_CATEGORY_META,
  RANKING_FORMULA_CONSTANTS,
  RANK_TIER_IDS,
  RANK_TIER_META,
  type LeaderboardCategoryId,
  type RankTierId,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import {
  loadGlobalLeaderboard,
  loadMyCompetitiveStanding,
  setLeaderboardPage,
  setSelectedLeaderboardCategory,
  setSelectedRankTier,
} from '../features/achievements/achievementsSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';

/**
 * Global Leaderboard screen (`/leaderboard`) backed exclusively by verified
 * FastAPI/SQLAlchemy server rankings, including Stage 16 Competitive Seasons & Tiers.
 */
export function LeaderboardPage() {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((state) => state.progression.authUser);
  const {
    leaderboardData,
    leaderboardLoading,
    leaderboardError,
    selectedLeaderboardCategory,
    selectedRankTier,
    leaderboardPage,
    competitiveSummary,
  } = useAppSelector((state) => state.achievements);

  useEffect(() => {
    void dispatch(
      loadGlobalLeaderboard({
        category: selectedLeaderboardCategory,
        page: leaderboardPage,
        pageSize: 10,
        tier: selectedLeaderboardCategory === 'competitive_rating' ? selectedRankTier : undefined,
      }),
    );
  }, [dispatch, selectedLeaderboardCategory, selectedRankTier, leaderboardPage]);

  useEffect(() => {
    if (authUser && selectedLeaderboardCategory === 'competitive_rating') {
      void dispatch(loadMyCompetitiveStanding());
    }
  }, [dispatch, authUser, selectedLeaderboardCategory]);

  const handleCategoryChange = (category: LeaderboardCategoryId) => {
    dispatch(setSelectedLeaderboardCategory(category));
  };

  const handleRefresh = () => {
    void dispatch(
      loadGlobalLeaderboard({
        category: selectedLeaderboardCategory,
        page: leaderboardPage,
        pageSize: 10,
        tier: selectedLeaderboardCategory === 'competitive_rating' ? selectedRankTier : undefined,
      }),
    );
    if (authUser && selectedLeaderboardCategory === 'competitive_rating') {
      void dispatch(loadMyCompetitiveStanding());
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

          <Link
            to="/achievements"
            className="inline-flex items-center gap-1.5 rounded border border-purple-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-purple-200 transition-colors hover:border-purple-300"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Achievements</span>
          </Link>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
              {GAME_IDENTITY.shortTitle} // Global Command Standings
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              GLOBAL LEADERBOARD
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={leaderboardLoading}
            className="inline-flex items-center gap-2 rounded border border-cyan-400/45 bg-veil-charcoal/85 px-4 py-2 font-mono text-xs uppercase tracking-wider text-cyan-200 transition-colors hover:border-cyan-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${leaderboardLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </header>

        {/* Category Tabs */}
        <section className="flex flex-wrap items-center gap-2 rounded border border-white/10 bg-veil-charcoal/80 p-3 backdrop-blur-md">
          {LEADERBOARD_CATEGORIES.map((catId) => {
            const meta = LEADERBOARD_CATEGORY_META[catId];
            const active = selectedLeaderboardCategory === catId;
            return (
              <button
                key={catId}
                type="button"
                aria-pressed={active}
                data-testid={`lb-category-${catId}`}
                onClick={() => handleCategoryChange(catId)}
                className={`inline-flex items-center gap-1.5 rounded border px-3.5 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
                  active
                    ? 'border-cyan-300 bg-cyan-500/20 text-white shadow-neon-cyan'
                    : 'border-white/10 bg-veil-surface/75 text-veil-muted hover:text-white'
                }`}
              >
                {!meta.available ? <Lock className="h-3 w-3 text-amber-300" /> : null}
                <span>{meta.label}</span>
              </button>
            );
          })}
        </section>

        {/* Competitive Season & Tier Filters (when Competitive Ranking is active) */}
        {selectedLeaderboardCategory === 'competitive_rating' ? (
          <section
            data-testid="lb-competitive-season-banner"
            className="nv-chamfer-panel flex flex-col gap-3 border border-cyan-400/35 bg-veil-charcoal/85 p-4 backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 text-amber-300" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
                    {leaderboardData?.season?.code ?? 'S1-SIGNAL-ZERO'} // ACTIVE SEASON
                  </p>
                  <p className="font-display text-base font-bold uppercase tracking-wider text-white">
                    {leaderboardData?.season?.title ?? 'Season 1: Signal Zero'}
                  </p>
                </div>
              </div>
              <p className="font-mono text-[11px] text-veil-muted">
                {RANKING_FORMULA_CONSTANTS.formulaSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <button
                type="button"
                data-testid="lb-tier-filter-all"
                onClick={() => dispatch(setSelectedRankTier('all'))}
                className={`rounded border px-2.5 py-1 uppercase transition-colors ${
                  selectedRankTier === 'all'
                    ? 'border-cyan-300 bg-cyan-500/20 text-white'
                    : 'border-white/15 bg-veil-surface/70 text-veil-muted hover:text-white'
                }`}
              >
                All Tiers
              </button>
              {RANK_TIER_IDS.map((tierId: RankTierId) => {
                const tMeta = RANK_TIER_META[tierId];
                const active = selectedRankTier === tierId;
                return (
                  <button
                    key={tierId}
                    type="button"
                    data-testid={`lb-tier-filter-${tierId}`}
                    onClick={() => dispatch(setSelectedRankTier(tierId))}
                    className={`rounded border px-2.5 py-1 uppercase transition-colors ${
                      active
                        ? tMeta.badgeClass
                        : 'border-white/15 bg-veil-surface/70 text-veil-muted hover:text-white'
                    }`}
                  >
                    {tMeta.label} ({tMeta.minRating}+)
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* Current Player Rank Highlight */}
        {leaderboardData?.currentPlayer ? (
          <section
            data-testid="lb-current-player-card"
            className="nv-chamfer-panel flex flex-wrap items-center justify-between gap-4 border border-purple-400/50 bg-purple-950/35 px-5 py-4 backdrop-blur-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded border border-cyan-300/60 bg-cyan-500/20 font-display text-sm font-extrabold text-cyan-100">
                {leaderboardData.currentPlayer.avatarLabel}
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-purple-200">
                  Your Verified Standing
                </p>
                <p className="font-display text-lg font-bold uppercase tracking-wider text-white">
                  #{leaderboardData.currentPlayer.rank} — {leaderboardData.currentPlayer.username}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 font-mono text-xs">
              <div>
                <p className="text-[10px] uppercase text-veil-muted">Level</p>
                <p className="font-bold text-cyan-200">LVL {leaderboardData.currentPlayer.level}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-veil-muted">Total XP</p>
                <p className="font-bold text-purple-200">
                  {leaderboardData.currentPlayer.totalXp} XP
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-veil-muted">
                  {leaderboardData.metricLabel}
                </p>
                <p className="font-bold text-amber-300">
                  {leaderboardData.currentPlayer.metricValue}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {/* Rankings Table / States */}
        <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/90 p-5 backdrop-blur-md">
          {leaderboardLoading ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="lb-loading"
              className="py-12 text-center font-mono text-xs uppercase tracking-wider text-cyan-200"
            >
              Querying server standings...
            </div>
          ) : leaderboardError ? (
            <div
              role="alert"
              data-testid="lb-error-state"
              className="flex flex-col items-center gap-3 py-10 text-center font-mono text-xs text-rose-200"
            >
              <AlertTriangle className="h-6 w-6 text-amber-300" />
              <p>{leaderboardError}</p>
              <button
                type="button"
                data-testid="lb-retry-btn"
                onClick={handleRefresh}
                className="rounded border border-cyan-300/70 bg-cyan-500/20 px-4 py-2 uppercase text-white hover:border-cyan-200"
              >
                Retry Query
              </button>
            </div>
          ) : leaderboardData && !leaderboardData.available ? (
            <div
              data-testid="lb-unavailable-state"
              className="flex flex-col items-center gap-2.5 py-12 text-center font-mono text-xs text-amber-200"
            >
              <Shield className="h-7 w-7 text-amber-300" />
              <p className="font-bold uppercase tracking-wider">Category Temporarily Unavailable</p>
              <p className="max-w-md text-slate-300">{leaderboardData.unavailableReason}</p>
            </div>
          ) : !leaderboardData || leaderboardData.entries.length === 0 ? (
            <div
              role="status"
              data-testid="lb-empty-state"
              className="py-12 text-center font-mono text-xs text-veil-muted"
            >
              {leaderboardData?.awaitingMatchIntegration
                ? 'Awaiting verified server competitive match results for this season/tier filter.'
                : 'No verified agent rankings recorded in the database yet. Register and complete operations on the Progression screen to enter global standings.'}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table data-testid="lb-rankings-list" className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/10 font-mono text-[10px] uppercase tracking-[0.2em] text-veil-muted">
                      <th scope="col" className="py-3 pr-4">Rank</th>
                      <th scope="col" className="py-3 pr-4">Operative</th>
                      {selectedLeaderboardCategory === 'competitive_rating' ? (
                        <>
                          <th scope="col" className="py-3 pr-4">Tier</th>
                          <th scope="col" className="py-3 pr-4">W / L</th>
                        </>
                      ) : (
                        <>
                          <th scope="col" className="py-3 pr-4">Level</th>
                          <th scope="col" className="py-3 pr-4">Total XP</th>
                        </>
                      )}
                      <th scope="col" className="py-3 pr-4">Bosses</th>
                      <th scope="col" className="py-3 pr-4">Achievements</th>
                      <th scope="col" className="py-3 text-right">{leaderboardData.metricLabel}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-xs">
                    {leaderboardData.entries.map((entry) => (
                      <tr
                        key={`${entry.rank}-${entry.username}`}
                        data-testid={`lb-row-${entry.username}`}
                        className={
                          entry.isCurrentUser
                            ? 'bg-cyan-500/15 text-white'
                            : 'text-slate-200 hover:bg-white/[0.03]'
                        }
                      >
                        <td className="py-3 pr-4 font-display text-sm font-extrabold text-cyan-300">
                          #{entry.rank}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-purple-400/45 bg-purple-950/60 font-display text-xs font-bold text-purple-100">
                              {entry.avatarLabel}
                            </span>
                            <span className="font-bold text-white">
                              {entry.username}
                              {entry.isCurrentUser ? (
                                <span className="ml-2 rounded border border-cyan-400/50 bg-cyan-500/20 px-1.5 py-0.5 text-[9px] text-cyan-200">
                                  YOU
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </td>
                        {selectedLeaderboardCategory === 'competitive_rating' ? (
                          <>
                            <td className="py-3 pr-4">
                              {entry.rankTier ? (
                                <span
                                  className={`rounded border px-2 py-0.5 text-[10px] uppercase ${
                                    RANK_TIER_META[entry.rankTier]?.badgeClass ?? ''
                                  }`}
                                >
                                  {RANK_TIER_META[entry.rankTier]?.label ?? entry.rankTier}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-3 pr-4 text-emerald-200">
                              {entry.wins ?? 0}W / {entry.losses ?? 0}L
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-3 pr-4 text-cyan-200">LVL {entry.level}</td>
                            <td className="py-3 pr-4 text-purple-200">{entry.totalXp} XP</td>
                          </>
                        )}
                        <td className="py-3 pr-4">{entry.bossesDefeated}</td>
                        <td className="py-3 pr-4">{entry.achievementsUnlocked}</td>
                        <td className="py-3 text-right font-bold text-amber-300">
                          {entry.metricValue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 font-mono text-xs">
                <span className="text-veil-muted">
                  Total Ranked Operatives: {leaderboardData.totalPlayers}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="lb-prev-page"
                    disabled={leaderboardData.page <= 1}
                    onClick={() => dispatch(setLeaderboardPage(leaderboardData.page - 1))}
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-veil-surface/80 px-3 py-1.5 uppercase text-slate-200 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <span data-testid="lb-page-indicator" className="px-2 text-cyan-200">
                    Page {leaderboardData.page} / {leaderboardData.totalPages}
                  </span>
                  <button
                    type="button"
                    data-testid="lb-next-page"
                    disabled={leaderboardData.page >= leaderboardData.totalPages}
                    onClick={() => dispatch(setLeaderboardPage(leaderboardData.page + 1))}
                    className="inline-flex items-center gap-1 rounded border border-white/15 bg-veil-surface/80 px-3 py-1.5 uppercase text-slate-200 hover:border-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Personal Ranked Match Ledger (Signed-in Operative) */}
        {selectedLeaderboardCategory === 'competitive_rating' && competitiveSummary ? (
          <section
            data-testid="lb-my-competitive-summary"
            className="nv-chamfer-panel border border-purple-400/35 bg-veil-charcoal/85 p-5 backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300">
                  Personal Competitive Ledger
                </p>
                <h2 className="font-display text-lg font-bold uppercase tracking-wider text-white">
                  {RANK_TIER_META[competitiveSummary.tier]?.label ?? competitiveSummary.tier} //{' '}
                  {competitiveSummary.rating} MMR
                </h2>
              </div>
              <div className="font-mono text-xs text-cyan-200">
                Record: {competitiveSummary.wins}W – {competitiveSummary.losses}L (Peak{' '}
                {competitiveSummary.peakRating})
              </div>
            </div>

            {competitiveSummary.recentMatches.length === 0 ? (
              <p className="mt-3 font-mono text-xs text-veil-muted">
                Complete verified cooperative matches to record seasonal rating history.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 font-mono text-xs">
                {competitiveSummary.recentMatches.slice(0, 5).map((m) => (
                  <li
                    key={m.sessionId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/10 bg-veil-surface/70 px-3 py-2"
                  >
                    <span className="text-white">
                      {m.missionId} ({m.outcome.toUpperCase()})
                    </span>
                    <span className={m.ratingDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                      {m.ratingBefore} → {m.ratingAfter} ({m.ratingDelta >= 0 ? '+' : ''}
                      {m.ratingDelta} MMR)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </div>
    </GameViewportLayout>
  );
}
