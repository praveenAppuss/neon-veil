import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  ENVIRONMENT_CATALOG,
  ENVIRONMENT_IDS,
  WORLD_MISSION_METADATA,
  getMissionsForEnvironment,
  type BossId,
  type EnvironmentId,
  type MissionCompletionRecord,
} from '@neon-veil/shared';
import { EnvironmentSvgPreview } from './EnvironmentSvgPreview';

interface WorldCommandMapProps {
  currentEnvironmentId: EnvironmentId;
  currentMissionId: string;
  unlockedEnvironmentIds: EnvironmentId[];
  unlockedMissionIds: string[];
  completedMissionIds: string[];
  missionResults: Record<string, MissionCompletionRecord>;
  defeatedBossIds?: BossId[];
  worldError: string | null;
  onDeployMission: (environmentId: EnvironmentId, missionId: string) => void;
}

/**
 * Interactive futuristic tactical command map for selecting game
 * environments, tracking sector progression, and launching or replaying missions.
 */
export function WorldCommandMap({
  currentEnvironmentId,
  currentMissionId,
  unlockedEnvironmentIds,
  unlockedMissionIds,
  completedMissionIds,
  missionResults,
  defeatedBossIds = [],
  worldError,
  onDeployMission,
}: WorldCommandMapProps) {
  const [selectedEnvId, setSelectedEnvId] = useState<EnvironmentId>(currentEnvironmentId);

  const selectedEnv = ENVIRONMENT_CATALOG[selectedEnvId];
  const isSelectedEnvUnlocked = unlockedEnvironmentIds.includes(selectedEnvId);
  const envMissions = getMissionsForEnvironment(selectedEnvId);

  return (
    <div className="flex flex-col gap-5">
      {/* Interactive Sector Network Map */}
      <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 p-4 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-veil-cyan">
              Aethelgard-9 Tactical Grid // Sector Uplink
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold uppercase tracking-[0.14em] text-white">
              WORLD EXPLORATION ({unlockedEnvironmentIds.length} / {ENVIRONMENT_IDS.length} SECTORS ONLINE)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <span className="rounded border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-emerald-200">
              Operations Completed: {completedMissionIds.length} / {WORLD_MISSION_METADATA.length}
            </span>
          </div>
        </div>

        {/* Visual Node Network */}
        <div
          data-testid="world-tactical-grid"
          className="relative mt-4 h-48 w-full overflow-hidden rounded border border-white/10 bg-[#050812]/90 sm:h-56"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(34,211,238,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.18) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {ENVIRONMENT_IDS.slice(0, -1).map((envId, idx) => {
              const from = ENVIRONMENT_CATALOG[envId].mapCoords;
              const nextId = ENVIRONMENT_IDS[idx + 1];
              const to = ENVIRONMENT_CATALOG[nextId].mapCoords;
              const unlocked = unlockedEnvironmentIds.includes(nextId);
              return (
                <line
                  key={`${envId}-${nextId}`}
                  x1={from.xPercent}
                  y1={from.yPercent}
                  x2={to.xPercent}
                  y2={to.yPercent}
                  stroke={unlocked ? '#22d3ee' : '#334155'}
                  strokeWidth="0.6"
                  strokeDasharray={unlocked ? undefined : '2 2'}
                />
              );
            })}
          </svg>

          {ENVIRONMENT_IDS.map((envId) => {
            const env = ENVIRONMENT_CATALOG[envId];
            const unlocked = unlockedEnvironmentIds.includes(envId);
            const active = selectedEnvId === envId;
            const envCompletedCount = getMissionsForEnvironment(envId).filter((m) =>
              completedMissionIds.includes(m.id),
            ).length;

            return (
              <button
                key={envId}
                type="button"
                data-testid={`world-node-${envId}`}
                onClick={() => setSelectedEnvId(envId)}
                style={{
                  left: `${env.mapCoords.xPercent}%`,
                  top: `${env.mapCoords.yPercent}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded border px-2.5 py-1.5 font-mono text-[10px] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  active
                    ? 'z-20 scale-105 border-cyan-300 bg-cyan-950/90 text-white shadow-neon-cyan'
                    : unlocked
                      ? 'z-10 border-white/25 bg-veil-charcoal/90 text-cyan-100 hover:border-cyan-400/60'
                      : 'z-10 border-white/10 bg-slate-900/80 text-slate-400 hover:border-slate-500'
                }`}
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap font-bold uppercase tracking-wider">
                  {unlocked ? (
                    <Compass className="h-3 w-3" style={{ color: env.accentHex }} />
                  ) : (
                    <Lock className="h-3 w-3 text-rose-300" />
                  )}
                  <span>{env.name}</span>
                  {envCompletedCount > 0 ? (
                    <span className="rounded bg-emerald-500/20 px-1 text-[9px] text-emerald-300">
                      {envCompletedCount}/2
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {worldError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded border border-rose-500/50 bg-rose-950/55 px-4 py-2.5 font-mono text-xs text-rose-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" />
          <span>{worldError}</span>
        </div>
      ) : null}

      {/* Split Workspace: Environment Selector Cards + Mission Briefing List */}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1.3fr]">
        {/* Left: All 5 Environment Cards */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {ENVIRONMENT_IDS.map((envId) => {
            const env = ENVIRONMENT_CATALOG[envId];
            const unlocked = unlockedEnvironmentIds.includes(envId);
            const selected = selectedEnvId === envId;
            const ops = getMissionsForEnvironment(envId);

            return (
              <button
                key={envId}
                type="button"
                data-testid={`env-card-${envId}`}
                onClick={() => setSelectedEnvId(envId)}
                className={`nv-chamfer-panel flex flex-col gap-3 border p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:flex-row ${
                  selected
                    ? 'border-cyan-300/80 bg-cyan-950/35 shadow-neon-cyan'
                    : unlocked
                      ? 'border-white/15 bg-veil-charcoal/80 hover:border-cyan-400/50'
                      : 'border-white/10 bg-veil-charcoal/45 opacity-80 hover:border-slate-500'
                }`}
              >
                <div className="w-full shrink-0 sm:w-44">
                  <EnvironmentSvgPreview environmentId={envId} locked={!unlocked} compact />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-veil-cyan">
                        {env.subtitle}
                      </p>
                      {!unlocked ? (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                      ) : (
                        <span className="font-mono text-[10px] uppercase text-emerald-300">
                          {ops.length} Missions
                        </span>
                      )}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold uppercase tracking-wider text-white">
                      {env.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-300">{env.description}</p>
                  </div>

                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-veil-muted">
                      Difficulty: {env.difficultyRating}/5 ({env.difficultyLabel})
                    </span>
                    {!unlocked ? (
                      <span className="truncate text-rose-200">{env.unlockRequirementLabel}</span>
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Right: Selected Environment Briefing & Available / Completed Missions */}
        <section
          data-testid="environment-briefing-panel"
          className="nv-chamfer-panel flex flex-col gap-4 border border-purple-400/30 bg-veil-charcoal/90 p-5 backdrop-blur-md"
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-purple-300">
              {selectedEnv.sectorLabel}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-[0.14em] text-white">
                {selectedEnv.name}
              </h3>
              <span className="rounded border border-white/15 bg-veil-surface/80 px-2.5 py-1 font-mono text-[10px] uppercase text-cyan-200">
                Hazard Level {selectedEnv.difficultyRating}/5 • {selectedEnv.difficultyLabel}
              </span>
            </div>
          </div>

          <EnvironmentSvgPreview environmentId={selectedEnvId} locked={!isSelectedEnvUnlocked} />

          <p className="text-sm leading-relaxed text-slate-300">{selectedEnv.description}</p>

          {!isSelectedEnvUnlocked ? (
            <div
              data-testid="locked-environment-banner"
              className="flex items-center gap-3 rounded border border-rose-500/45 bg-rose-950/40 p-3.5 font-mono text-xs text-rose-200"
            >
              <Lock className="h-4 w-4 shrink-0 text-rose-300" />
              <div>
                <p className="font-bold uppercase tracking-wider">Sector Access Restricted</p>
                <p className="mt-0.5 text-[11px] text-rose-100/80">
                  Unlock Requirement: {selectedEnv.unlockRequirementLabel}
                </p>
              </div>
            </div>
          ) : null}

          <div className="border-t border-white/10 pt-4">
            <h4 className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Sector Operations ({envMissions.length})
            </h4>

            <div className="flex flex-col gap-3">
              {envMissions.map((mission) => {
                const missionUnlocked =
                  isSelectedEnvUnlocked && unlockedMissionIds.includes(mission.id);
                const missionCompleted = completedMissionIds.includes(mission.id);
                const bossDefeated = Boolean(
                  mission.bossId && defeatedBossIds.includes(mission.bossId),
                );
                const result = missionResults[mission.id];
                const isSelectedCurrent = currentMissionId === mission.id;

                return (
                  <div
                    key={mission.id}
                    data-testid={`mission-card-${mission.id}`}
                    className={`rounded border p-4 transition-colors ${
                      isSelectedCurrent
                        ? 'border-cyan-400/65 bg-cyan-950/25'
                        : mission.bossId
                          ? 'border-rose-500/40 bg-veil-surface/85'
                          : 'border-white/15 bg-veil-surface/75'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                          <span
                            className={`rounded border px-1.5 py-0.5 ${
                              mission.bossId
                                ? 'border-rose-400/60 bg-rose-500/20 font-bold text-rose-200'
                                : mission.isOptional
                                  ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                                  : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                            }`}
                          >
                            {mission.bossId
                              ? 'Boss Raid'
                              : mission.isOptional
                                ? 'Optional Side Op'
                                : 'Campaign Mission'}
                          </span>
                          <span className="text-veil-muted">
                            Difficulty {mission.difficultyRating}/5
                          </span>
                          {missionCompleted ? (
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/20 px-1.5 py-0.5 text-emerald-200">
                              <CheckCircle2 className="h-3 w-3" />
                              {bossDefeated ? 'Boss Defeated' : 'Completed'}
                              {result ? ` (${result.completions}x)` : ''}
                            </span>
                          ) : null}
                        </div>
                        <h5 className="mt-1.5 font-display text-base font-bold uppercase tracking-wider text-white">
                          {mission.title}
                        </h5>
                      </div>

                      <div className="text-right font-mono text-[11px]">
                        <p className="text-purple-200">+{mission.baseMissionXp} Base XP</p>
                        <p className="text-amber-300">+{mission.xpPerElimination} XP / Kill</p>
                      </div>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {mission.description}
                    </p>

                    {result ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-4 font-mono text-[10px] text-emerald-200">
                        <span className="inline-flex items-center gap-1">
                          <Trophy className="h-3 w-3 text-amber-300" />
                          Best Score: {result.bestXp} XP
                        </span>
                        <span>Best Eliminations: {result.bestEliminations}</span>
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-[10px] text-veil-muted">
                        {missionUnlocked
                          ? isSelectedCurrent
                            ? 'Active Deployment Target'
                            : 'Ready for Deployment'
                          : `Requires: ${mission.unlockRequirementLabel}`}
                      </span>

                      {missionUnlocked ? (
                        <button
                          type="button"
                          data-testid={`deploy-mission-${mission.id}`}
                          onClick={() => onDeployMission(selectedEnvId, mission.id)}
                          className="inline-flex items-center gap-2 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-neon-cyan transition-all hover:border-cyan-200"
                        >
                          {missionCompleted ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5 text-cyan-200" />
                              <span>Replay Mission</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 text-veil-cyan" />
                              <span>Deploy Mission</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded border border-rose-400/40 bg-rose-950/50 px-3 py-1.5 font-mono text-[10px] uppercase text-rose-200">
                          <Lock className="h-3 w-3" />
                          Locked
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
