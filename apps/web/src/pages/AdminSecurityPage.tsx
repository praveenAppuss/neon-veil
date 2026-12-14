import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  GAME_IDENTITY,
  type AdminSecurityOverviewResponse,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { useAppSelector } from '../hooks/storeHooks';
import {
  fetchAdminSecurityOverview,
  liftPlayerRestriction,
  restrictPlayerAccount,
} from '../services/adminSecurityService';

/**
 * Restricted Administrator Security & Moderation Dashboard (`/admin/security`).
 * Strictly requires an authenticated database administrator account; non-admin
 * users are blocked cleanly without issuing admin API queries.
 */
export function AdminSecurityPage() {
  const authUser = useAppSelector((state) => state.progression.authUser);
  const isAdmin = authUser?.role === 'admin';

  const [overview, setOverview] = useState<AdminSecurityOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [targetUserId, setTargetUserId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [reason, setReason] = useState('');

  const loadOverview = useCallback(async () => {
    if (!isAdmin) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminSecurityOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch administrator security audit.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleRestrict = async (e: FormEvent) => {
    e.preventDefault();
    const uid = Number(targetUserId);
    const mins = Number(durationMinutes);
    if (!Number.isInteger(uid) || uid <= 0 || reason.trim().length < 4) {
      setError('Valid numeric User ID and moderation reason (>= 4 chars) are required.');
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      const res = await restrictPlayerAccount({
        target_user_id: uid,
        duration_minutes: Number.isFinite(mins) && mins >= 5 ? mins : 60,
        reason: reason.trim(),
      });
      setFeedback(`Temporary restriction applied to ${res.username} (ID ${res.userId}).`);
      setReason('');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restrict account.');
    }
  };

  const handleLift = async (uid: number) => {
    setError(null);
    setFeedback(null);
    try {
      const res = await liftPlayerRestriction({
        target_user_id: uid,
        reason: 'Manual admin review clearance.',
      });
      setFeedback(`Restriction lifted for ${res.username} (ID ${res.userId}).`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to lift restriction.');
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
            to="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded border border-cyan-400/35 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-200 transition-colors hover:border-cyan-300"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Leaderboard</span>
          </Link>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-rose-300">
              {GAME_IDENTITY.shortTitle} // Restricted Security Command
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              ANTI-CHEAT & MODERATION
            </h1>
          </div>

          {isAdmin ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-2 rounded border border-cyan-400/45 bg-veil-charcoal/85 px-4 py-2 font-mono text-xs uppercase tracking-wider text-cyan-200 hover:border-cyan-300 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Audit</span>
            </button>
          ) : null}
        </header>

        {!isAdmin ? (
          <section
            data-testid="admin-access-denied"
            className="nv-chamfer-panel flex flex-col items-center gap-3 border border-rose-500/60 bg-rose-950/40 p-10 text-center font-mono text-xs text-rose-100"
          >
            <Lock className="h-8 w-8 text-rose-400" />
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-white">
              403 // ADMINISTRATOR AUTHORIZATION REQUIRED
            </h2>
            <p className="max-w-md text-rose-200/90">
              Security event logs, anti-cheat suspicion records, and moderation controls are
              restricted exclusively to verified administrator accounts.
            </p>
          </section>
        ) : (
          <>
            {error ? (
              <div
                role="alert"
                className="flex items-center gap-2 rounded border border-rose-500/60 bg-rose-950/60 px-4 py-3 font-mono text-xs text-rose-100"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                <span>{error}</span>
              </div>
            ) : null}

            {feedback ? (
              <div
                role="status"
                aria-live="polite"
                data-testid="admin-moderation-feedback"
                className="flex items-center gap-2 rounded border border-emerald-400/60 bg-emerald-950/55 px-4 py-3 font-mono text-xs text-emerald-100"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                <span>{feedback}</span>
              </div>
            ) : null}

            {/* Summary KPI Cards */}
            <section className="grid gap-4 sm:grid-cols-3 font-mono text-xs">
              <div className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/90 p-4">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">
                  Recorded Security Events
                </p>
                <p data-testid="admin-kpi-events" className="mt-1 font-display text-2xl font-bold text-cyan-200">
                  {overview?.totalSecurityEvents ?? 0}
                </p>
              </div>
              <div className="nv-chamfer-panel border border-amber-400/35 bg-veil-charcoal/90 p-4">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">
                  Flagged Matches
                </p>
                <p data-testid="admin-kpi-flagged" className="mt-1 font-display text-2xl font-bold text-amber-300">
                  {overview?.flaggedMatchesCount ?? 0}
                </p>
              </div>
              <div className="nv-chamfer-panel border border-rose-400/35 bg-veil-charcoal/90 p-4">
                <p className="text-[10px] uppercase tracking-wider text-veil-muted">
                  Temporarily Restricted
                </p>
                <p data-testid="admin-kpi-restricted" className="mt-1 font-display text-2xl font-bold text-rose-300">
                  {overview?.restrictedAccountsCount ?? 0}
                </p>
              </div>
            </section>

            {/* Moderation Control + Active Restrictions */}
            <div className="grid gap-5 lg:grid-cols-2">
              <section className="nv-chamfer-panel border border-purple-400/35 bg-veil-charcoal/90 p-5 font-mono text-xs">
                <div className="flex items-center gap-2 text-purple-300">
                  <UserX className="h-4 w-4" />
                  <span className="font-bold uppercase tracking-[0.2em]">
                    Apply Temporary Restriction
                  </span>
                </div>
                <form onSubmit={handleRestrict} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="admin-target-uid"
                      className="block text-[10px] uppercase text-veil-muted"
                    >
                      Target User ID
                    </label>
                    <input
                      id="admin-target-uid"
                      data-testid="admin-target-uid-input"
                      type="number"
                      min={1}
                      required
                      value={targetUserId}
                      onChange={(e) => setTargetUserId(e.target.value)}
                      className="mt-1 w-full rounded border border-white/15 bg-veil-surface/90 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-duration"
                      className="block text-[10px] uppercase text-veil-muted"
                    >
                      Duration (Minutes)
                    </label>
                    <input
                      id="admin-duration"
                      data-testid="admin-duration-input"
                      type="number"
                      min={5}
                      max={43200}
                      required
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                      className="mt-1 w-full rounded border border-white/15 bg-veil-surface/90 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="admin-reason"
                      className="block text-[10px] uppercase text-veil-muted"
                    >
                      Audit Reason
                    </label>
                    <input
                      id="admin-reason"
                      data-testid="admin-reason-input"
                      type="text"
                      required
                      minLength={4}
                      maxLength={255}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="e.g. Repeated abnormal damage telemetry spikes"
                      className="mt-1 w-full rounded border border-white/15 bg-veil-surface/90 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      data-testid="admin-apply-restrict-btn"
                      className="rounded border border-rose-400/70 bg-rose-500/20 px-4 py-2 font-bold uppercase tracking-wider text-rose-100 hover:border-rose-300"
                    >
                      Apply Cooldown Restriction
                    </button>
                  </div>
                </form>
              </section>

              <section className="nv-chamfer-panel border border-rose-400/30 bg-veil-charcoal/90 p-5 font-mono text-xs">
                <div className="flex items-center gap-2 text-rose-300">
                  <ShieldAlert className="h-4 w-4" />
                  <span className="font-bold uppercase tracking-[0.2em]">
                    Active Restricted Accounts
                  </span>
                </div>
                <div data-testid="admin-restricted-list" className="mt-3 space-y-2">
                  {!overview || overview.restrictedAccounts.length === 0 ? (
                    <p className="text-veil-muted">No active temporary account restrictions.</p>
                  ) : (
                    overview.restrictedAccounts.map((acc) => (
                      <div
                        key={acc.userId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-rose-500/35 bg-veil-surface/80 p-3"
                      >
                        <div>
                          <p className="font-bold text-white">
                            {acc.username} (ID {acc.userId}) — Suspicion {acc.recentSuspicionScore}
                          </p>
                          <p className="text-[11px] text-rose-200">{acc.restrictionReason}</p>
                        </div>
                        <button
                          type="button"
                          data-testid={`admin-lift-btn-${acc.userId}`}
                          onClick={() => void handleLift(acc.userId)}
                          className="rounded border border-emerald-400/60 bg-emerald-500/20 px-3 py-1 text-[11px] uppercase text-emerald-100 hover:border-emerald-300"
                        >
                          Lift Restriction
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>

            {/* Suspicious Activity & Match Audits */}
            <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/90 p-5 font-mono text-xs">
              <h2 className="font-display text-base font-bold uppercase tracking-wider text-white">
                Recent Security Events ({overview?.securityEvents.length ?? 0})
              </h2>
              <div data-testid="admin-security-events-table" className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] uppercase text-veil-muted">
                      <th scope="col" className="py-2 pr-3">Event Type</th>
                      <th scope="col" className="py-2 pr-3">Profile</th>
                      <th scope="col" className="py-2 pr-3">Severity</th>
                      <th scope="col" className="py-2 pr-3">Points</th>
                      <th scope="col" className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(overview?.securityEvents ?? []).slice(0, 15).map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2 pr-3 font-bold text-cyan-200">{ev.eventType}</td>
                        <td className="py-2 pr-3 text-slate-200">{ev.profileKey}</td>
                        <td className="py-2 pr-3 uppercase text-amber-300">{ev.severity}</td>
                        <td className="py-2 pr-3 text-rose-200">+{ev.suspicionPoints}</td>
                        <td className="py-2 text-veil-muted">{ev.actionTaken}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </GameViewportLayout>
  );
}
