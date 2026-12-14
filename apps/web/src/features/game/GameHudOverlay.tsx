import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Crosshair,
  Pause,
  Radar,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import {
  GAME_IDENTITY,
  WEAPON_CATALOG,
  WEAPON_RARITY_META,
  computeLevelProgress,
  type CombatHudSnapshot,
  type EnvironmentEventPayload,
  type LevelUpPayload,
  type MissionSnapshot,
} from '@neon-veil/shared';

interface GameHudOverlayProps {
  districtName: string;
  sectorLabel: string;
  combatHud: CombatHudSnapshot;
  mission: MissionSnapshot | null;
  playerLevel: number;
  savedTotalXp: number;
  upgradePoints: number;
  levelUpEvent: LevelUpPayload | null;
  environmentEvent?: EnvironmentEventPayload | null;
  isMuted?: boolean;
  onToggleMute?: () => void;
  isPaused: boolean;
  isEnded: boolean;
  onPauseClick: () => void;
}

const NOTIF_TONE_CLASSES: Record<'cyan' | 'violet' | 'emerald' | 'crimson', string> = {
  cyan: 'border-cyan-400/50 bg-cyan-950/70 text-cyan-200',
  violet: 'border-purple-400/50 bg-purple-950/70 text-purple-200',
  emerald: 'border-emerald-400/55 bg-emerald-950/75 text-emerald-200',
  crimson: 'border-rose-500/55 bg-rose-950/75 text-rose-200',
};

/**
 * Cyberpunk combat & mission HUD showing health, weapon/ammo, waves,
 * live mission objectives, player XP, mission notifications, and hints.
 */
export function GameHudOverlay({
  districtName,
  sectorLabel,
  combatHud,
  mission,
  playerLevel,
  savedTotalXp,
  upgradePoints,
  levelUpEvent,
  environmentEvent = null,
  isMuted = false,
  onToggleMute,
  isPaused,
  isEnded,
  onPauseClick,
}: GameHudOverlayProps) {
  const { health, weapon, enemies } = combatHud;
  const hpPercent = Math.max(0, Math.min(100, (health.hp / Math.max(1, health.maxHp)) * 100));
  const lowHealth = hpPercent <= 30;
  const effectiveXp = mission ? mission.totalPlayerXp : savedTotalXp;
  const liveLevelProgress = mission?.levelProgress ?? computeLevelProgress(effectiveXp);
  const displayLevel = Math.max(playerLevel, liveLevelProgress.level);
  const xpProgressPercent = Math.min(100, Math.round(liveLevelProgress.progressRatio * 100));
  const weaponMeta = WEAPON_CATALOG[weapon.weaponId] ?? WEAPON_CATALOG.pistol;
  const weaponRarity = WEAPON_RARITY_META[weapon.rarity ?? weaponMeta.rarity];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-5">
      {/* Top Row: Integrity + Mission Objectives | Notification | Wave + Threats + Pause */}
      <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-4">
        {/* Left Column: District, Health, XP & Active Objectives */}
        <div className="flex w-full max-w-[16.5rem] flex-col gap-2 sm:max-w-sm sm:gap-2.5">
          <div
            className={`nv-chamfer-panel border bg-veil-charcoal/85 px-4 py-3 backdrop-blur-md transition-colors ${
              health.isInvulnerable || lowHealth ? 'border-rose-500/60' : 'border-cyan-400/30'
            }`}
          >
            <div className="flex items-center justify-between gap-3 font-mono text-[10px] uppercase tracking-[0.2em]">
              <span className="text-veil-cyan">{GAME_IDENTITY.shortTitle}</span>
              <span data-testid="hud-player-xp" className="inline-flex items-center gap-1 text-purple-300">
                <Sparkles className="h-3 w-3" />
                LVL {displayLevel} // {effectiveXp} XP
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[9px] text-veil-muted">
              <span>
                Next Lvl: {liveLevelProgress.currentLevelXp}/{liveLevelProgress.xpForNextLevel}
              </span>
              {upgradePoints > 0 ? (
                <span className="rounded border border-purple-400/40 bg-purple-500/20 px-1.5 py-0.5 text-purple-200">
                  {upgradePoints} PT READY
                </span>
              ) : null}
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-400 to-cyan-400 transition-all duration-200"
                style={{ width: `${xpProgressPercent}%` }}
              />
            </div>
            <h2 className="mt-0.5 font-display text-base font-bold uppercase tracking-[0.14em] text-white sm:text-lg">
              {districtName}
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-wider text-veil-muted">
              {sectorLabel}
            </p>

            {/* Player Health Bar */}
            <div className="mt-2.5 space-y-1">
              <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-wider">
                <span className="inline-flex items-center gap-1 text-slate-200">
                  <Shield className={`h-3 w-3 ${lowHealth ? 'text-rose-400' : 'text-veil-cyan'}`} />
                  Integrity
                </span>
                <span
                  data-testid="hud-health-value"
                  className={lowHealth ? 'text-rose-300' : 'text-cyan-200'}
                >
                  {health.hp} / {health.maxHp}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Player Integrity"
                aria-valuenow={health.hp}
                aria-valuemin={0}
                aria-valuemax={health.maxHp}
                className="h-2 w-full overflow-hidden rounded-full bg-slate-800/95"
              >
                <div
                  data-testid="hud-health-bar"
                  className={`h-full rounded-full transition-all duration-150 ${
                    lowHealth
                      ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                      : 'bg-gradient-to-r from-cyan-400 to-purple-400'
                  }`}
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>
          </div>

          {mission ? (
            <div className="rounded border border-purple-400/25 bg-veil-charcoal/80 px-3.5 py-2.5 backdrop-blur-md">
              <p
                data-testid="hud-mission-title"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-300"
              >
                {mission.missionTitle}
              </p>
              <ul className="mt-2 space-y-1.5" aria-label="Mission objectives">
                {mission.objectives.map((obj) => (
                  <li
                    key={obj.id}
                    className={`flex items-center justify-between gap-2 font-mono text-[11px] transition-colors ${
                      obj.completed ? 'text-emerald-300' : 'text-slate-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      {obj.completed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-cyan-400/70" />
                      )}
                      <span className={obj.completed ? 'line-through opacity-80' : ''}>
                        {obj.label}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] text-cyan-200">
                      {obj.current}/{obj.target}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Center Notification & Level-Up Banner */}
        <div className="flex flex-col items-center gap-2">
          {levelUpEvent ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="hud-level-up-banner"
              className="nv-skill-unlock rounded border border-purple-300/75 bg-purple-950/85 px-5 py-2 text-center font-mono shadow-neon-violet backdrop-blur-md"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-cyan-300">
                Level Up // Rank {levelUpEvent.newLevel}
              </p>
              <p className="text-xs font-semibold text-white">
                +{levelUpEvent.upgradePointsGained} Skill Upgrade Point
                {levelUpEvent.upgradePointsGained > 1 ? 's' : ''} Earned
              </p>
            </div>
          ) : null}

          {mission?.latestNotification ? (
            <div
              key={mission.latestNotification.id}
              role="status"
              aria-live="polite"
              data-testid="hud-mission-notification"
              className={`nv-screen-enter hidden rounded border px-4 py-2 text-center font-mono backdrop-blur-md md:block ${
                NOTIF_TONE_CLASSES[mission.latestNotification.tone]
              }`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.24em]">
                {mission.latestNotification.title}
              </p>
              <p className="text-xs text-white/90">{mission.latestNotification.message}</p>
            </div>
          ) : null}

          {environmentEvent && environmentEvent.kind !== 'environment_loaded' ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="hud-environment-event"
              className={`rounded border px-3.5 py-1.5 text-center font-mono text-[11px] backdrop-blur-md ${
                environmentEvent.kind === 'hazard_damage'
                  ? 'border-rose-400/60 bg-rose-950/75 text-rose-200'
                  : 'border-emerald-400/60 bg-emerald-950/75 text-emerald-200'
              }`}
            >
              {environmentEvent.kind === 'hazard_damage'
                ? `HAZARD: ${environmentEvent.label} (-${environmentEvent.damageApplied ?? 0} HP)`
                : `SECURITY OVERRIDE: ${environmentEvent.label} OPEN`}
            </div>
          ) : null}

          {combatHud.boss ? (
            <div
              data-testid="boss-battle-hud"
              className={`nv-chamfer-panel w-72 border bg-veil-obsidian/90 px-4 py-2.5 backdrop-blur-md transition-all sm:w-96 ${
                combatHud.boss.defeated
                  ? 'border-emerald-400/65 shadow-neon-cyan'
                  : combatHud.boss.vulnerable
                    ? 'border-amber-400/75 shadow-neon-violet'
                    : 'border-rose-500/65 shadow-[0_0_24px_rgba(244,63,94,0.28)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
                <span className="inline-flex items-center gap-1.5 font-bold text-rose-300">
                  <Skull className="h-3.5 w-3.5 text-rose-400" />
                  {combatHud.boss.name}
                </span>
                <span
                  data-testid="boss-phase-badge"
                  className="rounded border border-purple-400/50 bg-purple-950/70 px-1.5 py-0.5 text-[9px] text-purple-200"
                >
                  PHASE {combatHud.boss.phase}/3 // {combatHud.boss.phaseLabel}
                </span>
              </div>

              <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
                <span className="truncate text-[9px] uppercase tracking-wider text-veil-muted">
                  {combatHud.boss.codename}
                </span>
                <span data-testid="boss-hp-text" className="font-bold text-rose-200">
                  {combatHud.boss.hp} / {combatHud.boss.maxHp} ({combatHud.boss.hpPercent}%)
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={`Boss Health ${combatHud.boss.name}`}
                aria-valuenow={combatHud.boss.hp}
                aria-valuemin={0}
                aria-valuemax={combatHud.boss.maxHp}
                className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-900/95 ring-1 ring-white/10"
              >
                <div
                  data-testid="boss-hp-bar"
                  className={`h-full rounded-full transition-all duration-150 ${
                    combatHud.boss.defeated
                      ? 'bg-emerald-400'
                      : combatHud.boss.vulnerable
                        ? 'bg-gradient-to-r from-amber-400 via-rose-500 to-purple-500'
                        : 'bg-gradient-to-r from-rose-600 via-rose-400 to-purple-500'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, combatHud.boss.hpPercent))}%` }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[9px]">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`h-1.5 w-5 rounded-full transition-colors ${
                        (combatHud.boss?.phase ?? 1) >= step ? 'bg-rose-400' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>

                {combatHud.boss.defeated ? (
                  <span className="font-bold uppercase tracking-wider text-emerald-300">
                    TARGET NEUTRALIZED
                  </span>
                ) : combatHud.boss.shieldActive ? (
                  <span
                    data-testid="boss-shield-badge"
                    className="inline-flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-950/70 px-1.5 py-0.5 text-cyan-200"
                  >
                    <Shield className="h-2.5 w-2.5" />
                    SHIELD ACTIVE (-65% DMG)
                  </span>
                ) : combatHud.boss.vulnerable ? (
                  <span
                    data-testid="boss-vulnerable-badge"
                    className="inline-flex items-center gap-1 rounded border border-amber-400/60 bg-amber-950/70 px-1.5 py-0.5 text-amber-200"
                  >
                    <Zap className="h-2.5 w-2.5" />
                    CORE EXPOSED (+30% DMG)
                  </span>
                ) : null}
              </div>

              {combatHud.boss.activeTelegraph && !combatHud.boss.defeated ? (
                <div
                  data-testid="boss-telegraph-alert"
                  className="mt-1.5 flex items-center justify-center gap-1.5 rounded border border-rose-400/60 bg-rose-950/80 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-200"
                >
                  <AlertTriangle className="h-3 w-3 shrink-0 text-amber-300" />
                  <span>WARNING: {combatHud.boss.activeTelegraph}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Right Column: Wave Info, Nearby Threats, Pause */}
        <div className="flex flex-wrap items-center gap-2.5">
          {mission ? (
            <div
              data-testid="hud-wave-status"
              className="flex items-center gap-2 rounded border border-cyan-400/30 bg-veil-charcoal/85 px-3 py-2 font-mono text-xs backdrop-blur-md"
            >
              <Waves className="h-3.5 w-3.5 text-veil-cyan" />
              {mission.wave.status === 'intermission' ? (
                <span className="text-amber-300">
                  Next Wave: {mission.wave.intermissionSecondsRemaining}s
                </span>
              ) : (
                <span className="text-cyan-200">
                  Wave {mission.wave.currentWave}/{mission.wave.totalWaves}
                </span>
              )}
            </div>
          ) : null}

          <div className="flex items-center gap-2 rounded border border-purple-400/30 bg-veil-charcoal/85 px-3 py-2 font-mono text-xs backdrop-blur-md">
            <Radar className="h-3.5 w-3.5 text-purple-300" />
            <span className="hidden text-veil-muted sm:inline">Threats:</span>
            <span
              data-testid="hud-nearby-enemies"
              className={enemies.nearbyCount > 0 ? 'font-bold text-rose-300' : 'text-cyan-200'}
            >
              {enemies.nearbyCount}
            </span>
          </div>

          {onToggleMute ? (
            <button
              type="button"
              data-testid="hud-mute-toggle"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              aria-pressed={isMuted}
              className={`pointer-events-auto inline-flex items-center gap-1.5 rounded border px-3 py-2 font-mono text-xs uppercase tracking-wider backdrop-blur-md transition-colors ${
                isMuted
                  ? 'border-rose-400/55 bg-rose-950/75 text-rose-200'
                  : 'border-white/20 bg-veil-charcoal/85 text-slate-200 hover:border-cyan-300 hover:text-cyan-200'
              }`}
            >
              {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Audio'}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onPauseClick}
            disabled={isPaused || isEnded}
            aria-label="Pause Game"
            className="pointer-events-auto inline-flex items-center gap-2 rounded border border-cyan-400/40 bg-veil-charcoal/85 px-3.5 py-2 font-mono text-xs uppercase tracking-wider text-cyan-200 backdrop-blur-md transition-all hover:border-cyan-300 hover:bg-cyan-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-50"
          >
            <Pause className="h-3.5 w-3.5" />
            <span>Pause</span>
            <span className="rounded border border-white/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-veil-muted">
              ESC
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Row: Controls + Weapon/Ammo + Brand */}
      <div className="flex flex-wrap items-end justify-between gap-2.5 sm:gap-3">
        <div className="hidden flex-wrap items-center gap-3 rounded border border-white/10 bg-veil-charcoal/80 px-3.5 py-2 font-mono text-[11px] text-slate-300 backdrop-blur-md md:flex">
          <span>
            <kbd className="rounded border border-cyan-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-cyan-200">
              WASD
            </kbd>{' '}
            Move
          </span>
          <span className="text-slate-600">|</span>
          <span>
            <kbd className="rounded border border-cyan-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-cyan-200">
              LMB
            </kbd>{' '}
            Fire
          </span>
          <span className="text-slate-600">|</span>
          <span>
            <kbd className="rounded border border-purple-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-purple-200">
              1-3
            </kbd>{' '}
            Weapons
          </span>
          <span className="text-slate-600">|</span>
          <span>
            <kbd className="rounded border border-purple-400/35 bg-slate-900 px-1.5 py-0.5 text-[10px] text-purple-200">
              R
            </kbd>{' '}
            Reload
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 px-4 py-2.5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-purple-300">
                  <Crosshair className="h-3 w-3 text-veil-cyan" />
                  Slot {weapon.slotNumber}
                </span>
                <span
                  data-testid="hud-weapon-rarity"
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${weaponRarity.badgeBorderClass} ${weaponRarity.badgeBgClass} ${weaponRarity.badgeTextClass}`}
                >
                  {weaponRarity.label}
                </span>
              </div>
              {weapon.isReloading ? (
                <span
                  data-testid="hud-reloading-badge"
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-amber-300"
                >
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  Reloading...
                </span>
              ) : null}
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-5">
              <span
                data-testid="hud-weapon-name"
                className="font-display text-sm font-bold uppercase tracking-wider text-white"
              >
                {weapon.weaponName}
              </span>
              <span data-testid="hud-ammo-value" className="font-mono text-sm font-bold text-cyan-200">
                {weapon.ammoInMag}
                <span className="text-xs font-normal text-veil-muted"> / {weapon.reserveAmmo}</span>
              </span>
            </div>
          </div>

          <span className="hidden rounded border border-white/10 bg-veil-charcoal/75 px-3 py-1.5 font-mono text-[10px] tracking-wider text-veil-muted backdrop-blur-sm lg:inline">
            {GAME_IDENTITY.developerCredit}
          </span>
        </div>
      </div>
    </div>
  );
}
