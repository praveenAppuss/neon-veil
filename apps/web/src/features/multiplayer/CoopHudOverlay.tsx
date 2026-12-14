import { Suspense, lazy, useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  CheckCircle2,
  Crown,
  Crosshair,
  Gamepad2,
  MessageSquare,
  Radio,
  RotateCcw,
  Send,
  ShieldAlert,
  Skull,
  Sparkles,
  Trophy,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  BRIDGE_EVENT_NAMES,
  ENVIRONMENT_CATALOG,
  MULTIPLAYER_CHAT_MAX_LENGTH,
  SCENE_KEYS,
  getWorldMissionMeta,
  type CoopClaimRewardResponse,
  type CoopMissionCompletedPayload,
  type CoopObjectiveState,
  type CoopSessionSnapshot,
  type MultiplayerConnectionStatus,
  type SkillLevelsMap,
  type WeaponId,
  type WeaponUpgradesMap,
} from '@neon-veil/shared';
import type { GameBridge } from '@neon-veil/game';
import type { CoopFailureState } from './multiplayerSlice';

const LazyPhaserCanvas = lazy(() =>
  import('../game/PhaserCanvas').then((m) => ({ default: m.PhaserCanvas })),
);

const TACTICAL_WEAPONS: ReadonlyArray<{
  id: 'pistol' | 'assault_rifle' | 'energy_weapon';
  label: string;
  rawDamage: number;
}> = [
  { id: 'pistol', label: 'Pulse Pistol', rawDamage: 28 },
  { id: 'assault_rifle', label: 'Neon Rifle', rawDamage: 22 },
  { id: 'energy_weapon', label: 'Arc Cannon', rawDamage: 48 },
];

interface CoopHudOverlayProps {
  coopState: CoopSessionSnapshot;
  localPlayerId: string | null;
  connectionStatus: MultiplayerConnectionStatus;
  coopCompletion: CoopMissionCompletedPayload | null;
  coopFailure: CoopFailureState | null;
  coopNotification: string | null;
  claimStatus: 'idle' | 'claiming' | 'claimed' | 'error';
  claimResult: CoopClaimRewardResponse | null;
  claimError: string | null;
  isAuthenticated: boolean;
  totalXp: number;
  skills: SkillLevelsMap;
  equippedLoadout: (WeaponId | null)[];
  weaponUpgrades: WeaponUpgradesMap;
  onDismissNotification: () => void;
  onSendPlayerSync: (payload: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angleRad: number;
    animState: 'idle' | 'moving';
    hp?: number;
    maxHp?: number;
  }) => void;
  onSendAttack: (
    targetId: string,
    weaponId: string,
    rawDamage: number,
    isCritical: boolean,
  ) => void;
  onSendObjectiveAction: (
    actionType: 'collect_item' | 'activate_point' | 'reach_zone',
    targetId: string,
  ) => void;
  onSendChat: (text: string) => void;
  onClaimRewards: (sessionId: string) => void;
  onLeaveSession: () => void;
}

function getActionForObjective(obj: CoopObjectiveState): {
  actionType: 'collect_item' | 'activate_point' | 'reach_zone';
  label: string;
} | null {
  if (obj.completed) {
    return null;
  }
  switch (obj.type) {
    case 'collect_items':
      return { actionType: 'collect_item', label: 'Collect Cache' };
    case 'activate_points':
      return { actionType: 'activate_point', label: 'Activate Relay' };
    case 'reach_location':
      return { actionType: 'reach_zone', label: 'Secure Zone' };
    default:
      return null;
  }
}

/**
 * Cooperative Tactical HUD for Stage 15 Active Multiplayer Sessions:
 * teammate vitals & status, shared wave/objective progression, authoritative
 * target combat controls, optional live Phaser canvas viewport, HTML-safe team chat,
 * and Team Victory / Defeat result overlays.
 */
export function CoopHudOverlay({
  coopState,
  localPlayerId,
  connectionStatus,
  coopCompletion,
  coopFailure,
  coopNotification,
  claimStatus,
  claimResult,
  claimError,
  isAuthenticated,
  totalXp,
  skills,
  equippedLoadout,
  weaponUpgrades,
  onDismissNotification,
  onSendPlayerSync,
  onSendAttack,
  onSendObjectiveAction,
  onSendChat,
  onClaimRewards,
  onLeaveSession,
}: CoopHudOverlayProps) {
  const [selectedWeapon, setSelectedWeapon] = useState<'pistol' | 'assault_rifle' | 'energy_weapon'>(
    'pistol',
  );
  const [chatInput, setChatInput] = useState('');
  const [showPhaserView, setShowPhaserView] = useState(false);
  const [bridge, setBridge] = useState<GameBridge | null>(null);

  const missionMeta = getWorldMissionMeta(coopState.missionId);
  const envMeta = ENVIRONMENT_CATALOG[coopState.environmentId];
  const isConnected = connectionStatus === 'connected';
  const isSessionActive = coopState.status === 'active';

  // Forward local Phaser player movement and weapon strikes to authoritative server WS
  useEffect(() => {
    if (!bridge) {
      return;
    }
    const offMove = bridge.on(BRIDGE_EVENT_NAMES.GAME_COOP_LOCAL_PLAYER_MOVE, (pos) => {
      onSendPlayerSync(pos);
    });
    const offAttack = bridge.on(BRIDGE_EVENT_NAMES.GAME_COOP_ATTACK_ENEMY, (atk) => {
      onSendAttack(atk.targetId, atk.weaponId, atk.rawDamage, atk.isCritical);
    });
    return () => {
      offMove();
      offAttack();
    };
  }, [bridge, onSendPlayerSync, onSendAttack]);

  // Push remote teammate avatars into Phaser whenever authoritative state updates
  useEffect(() => {
    if (!bridge) {
      return;
    }
    const remoteOnly = coopState.players.filter((p) => p.playerId !== localPlayerId);
    bridge.emit(BRIDGE_EVENT_NAMES.UI_COOP_REMOTE_PLAYERS, { players: remoteOnly });
  }, [bridge, coopState.players, localPlayerId]);

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || !isConnected || !isSessionActive) {
      return;
    }
    onSendChat(trimmed.slice(0, MULTIPLAYER_CHAT_MAX_LENGTH));
    setChatInput('');
  };

  const activeWeaponSpec =
    TACTICAL_WEAPONS.find((w) => w.id === selectedWeapon) ?? TACTICAL_WEAPONS[0];

  return (
    <div data-testid="coop-hud-overlay" className="mt-5 flex flex-col gap-4">
      {/* Reconnection / Live Link Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-cyan-400/35 bg-veil-surface/90 px-4 py-2.5 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-cyan-200">
            <Radio className="h-3.5 w-3.5 text-emerald-400" />
            {envMeta?.name ?? coopState.environmentId} // {missionMeta.title}
          </span>
          <span
            data-testid="coop-wave-counter"
            className="rounded border border-purple-400/45 bg-purple-950/50 px-2.5 py-0.5 text-[11px] uppercase text-purple-200"
          >
            Wave {coopState.waveNumber} / {coopState.totalWaves}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {connectionStatus === 'reconnecting' ? (
            <span
              data-testid="coop-reconnecting-badge"
              className="inline-flex items-center gap-1.5 rounded border border-amber-400/65 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold uppercase text-amber-200"
            >
              <RotateCcw className="h-3 w-3 animate-spin" />
              Reconnecting Uplink...
            </span>
          ) : isConnected ? (
            <span
              data-testid="coop-link-synced-badge"
              className="inline-flex items-center gap-1.5 rounded border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-1 text-[11px] uppercase text-emerald-200"
            >
              <Wifi className="h-3 w-3" />
              Co-op Link Synced
            </span>
          ) : (
            <span
              data-testid="coop-link-offline-badge"
              className="inline-flex items-center gap-1.5 rounded border border-rose-400/50 bg-rose-500/15 px-2.5 py-1 text-[11px] uppercase text-rose-200"
            >
              <WifiOff className="h-3 w-3" />
              Uplink Degraded
            </span>
          )}

          <button
            type="button"
            data-testid="coop-toggle-phaser-btn"
            onClick={() => setShowPhaserView((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded border border-cyan-300/60 bg-cyan-500/15 px-3 py-1 text-[11px] uppercase tracking-wider text-cyan-100 transition-colors hover:border-cyan-200"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>{showPhaserView ? 'Hide Phaser View' : 'Launch Co-op Phaser View'}</span>
          </button>
        </div>
      </div>

      {/* Combat / Objective Notification */}
      {coopNotification ? (
        <div
          role="status"
          aria-live="polite"
          data-testid="coop-notification-banner"
          className="flex items-center justify-between gap-2 rounded border border-purple-400/55 bg-purple-950/55 px-4 py-2 font-mono text-xs text-purple-100"
        >
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            {coopNotification}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onDismissNotification}
            className="rounded p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Optional Synchronized Phaser Tactical Viewport */}
      {showPhaserView ? (
        <div
          data-testid="coop-phaser-viewport"
          className="rounded border border-cyan-400/40 bg-[#050812] p-2"
        >
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center font-mono text-xs text-cyan-300">
                Initializing Co-op Tactical Viewport...
              </div>
            }
          >
            <LazyPhaserCanvas
              initialScene={SCENE_KEYS.FORGOTTEN_DISTRICT}
              initialEnvironmentId={coopState.environmentId}
              initialMissionId={coopState.missionId}
              initialTotalXp={totalXp}
              initialSkills={skills}
              initialLoadout={equippedLoadout}
              initialWeaponUpgrades={weaponUpgrades}
              onBridgeReady={setBridge}
            />
          </Suspense>
        </div>
      ) : null}

      {/* Teammate Cards */}
      <section aria-label="Squad Vitals">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
          Squad Telemetry ({coopState.players.length} Operatives)
        </p>
        <div data-testid="coop-teammate-cards" className="grid gap-3 sm:grid-cols-2">
          {coopState.players.map((player) => {
            const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
            const isSelf = player.playerId === localPlayerId;
            return (
              <div
                key={player.playerId}
                data-testid={`coop-player-card-${player.playerId}`}
                className={`rounded border p-3 font-mono text-xs ${
                  player.isDead
                    ? 'border-rose-500/50 bg-rose-950/30 opacity-75'
                    : player.connected
                      ? 'border-cyan-400/35 bg-veil-surface/85'
                      : 'border-amber-400/40 bg-slate-900/75 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-cyan-400/50 bg-cyan-950/70 font-display text-[11px] font-bold text-cyan-200">
                      {player.avatarLabel}
                    </span>
                    <div>
                      <p className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-white">
                        {player.isHost ? <Crown className="h-3 w-3 text-amber-300" /> : null}
                        <span>{player.displayName}</span>
                        {isSelf ? <span className="text-[10px] text-cyan-300">(YOU)</span> : null}
                      </p>
                      <p className="text-[10px] text-veil-muted">
                        POS ({Math.round(player.x)}, {Math.round(player.y)}) • {player.animState}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] uppercase ${
                      player.isDead
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : player.connected
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                          : 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {player.isDead ? 'KIA' : player.connected ? 'ONLINE' : 'OFFLINE'}
                  </span>
                </div>

                {/* Health Bar */}
                <div className="mt-2.5">
                  <div className="mb-1 flex justify-between text-[10px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Activity className="h-3 w-3 text-emerald-400" />
                      HP {player.hp} / {player.maxHp}
                    </span>
                    <span className="text-purple-200">
                      DMG {player.damageDealt} • KILLS {player.kills}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${player.displayName} health`}
                    aria-valuenow={player.hp}
                    aria-valuemin={0}
                    aria-valuemax={player.maxHp}
                    className="h-1.5 w-full overflow-hidden rounded bg-slate-800"
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Shared Objectives + Cooperative Targets */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Shared Objectives */}
        <section
          data-testid="coop-objectives-panel"
          className="rounded border border-purple-400/35 bg-veil-surface/80 p-4 font-mono text-xs"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-purple-300">
            Shared Mission Objectives
          </p>
          <ul className="mt-3 space-y-2.5">
            {coopState.objectives.map((obj) => {
              const action = getActionForObjective(obj);
              const pct = Math.max(0, Math.min(100, (obj.current / Math.max(1, obj.target)) * 100));
              return (
                <li
                  key={obj.id}
                  data-testid={`coop-objective-${obj.id}`}
                  className={`rounded border p-2.5 ${
                    obj.completed
                      ? 'border-emerald-400/45 bg-emerald-950/25'
                      : 'border-white/10 bg-veil-charcoal/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-100">
                      {obj.completed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Crosshair className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                      )}
                      {obj.label}
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-cyan-200">
                      {obj.current}/{obj.target}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                      <div
                        className={`h-full transition-all ${
                          obj.completed ? 'bg-emerald-400' : 'bg-cyan-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {action && isSessionActive ? (
                      <button
                        type="button"
                        data-testid={`coop-obj-action-${obj.id}`}
                        disabled={!isConnected}
                        onClick={() =>
                          onSendObjectiveAction(action.actionType, `${obj.id}:${obj.current + 1}`)
                        }
                        className="rounded border border-purple-400/60 bg-purple-500/20 px-2 py-0.5 text-[10px] uppercase text-purple-100 hover:border-purple-300 disabled:opacity-45"
                      >
                        {action.label}
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Shared Enemies & Boss Targets */}
        <section
          data-testid="coop-enemies-panel"
          className="rounded border border-rose-400/35 bg-veil-surface/80 p-4 font-mono text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-rose-300">
              Synchronized Hostiles ({coopState.enemies.filter((e) => !e.defeated).length} Active)
            </p>
            <select
              aria-label="Co-op Weapon"
              data-testid="coop-weapon-select"
              value={selectedWeapon}
              onChange={(e) =>
                setSelectedWeapon(e.target.value as 'pistol' | 'assault_rifle' | 'energy_weapon')
              }
              className="rounded border border-white/15 bg-veil-charcoal px-2 py-1 text-[10px] text-cyan-200 focus:border-cyan-400 focus:outline-none"
            >
              {TACTICAL_WEAPONS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label} ({w.rawDamage} DMG)
                </option>
              ))}
            </select>
          </div>

          <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
            {coopState.enemies.map((enemy) => {
              const hpPct = Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
              return (
                <li
                  key={enemy.enemyId}
                  data-testid={`coop-enemy-${enemy.enemyId}`}
                  className={`rounded border p-2.5 ${
                    enemy.defeated
                      ? 'border-white/10 bg-slate-900/50 opacity-55'
                      : enemy.isBoss
                        ? 'border-rose-400/60 bg-rose-950/35'
                        : 'border-white/15 bg-veil-charcoal/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-bold text-white">
                      {enemy.isBoss ? (
                        <span className="rounded border border-rose-400/70 bg-rose-500/25 px-1.5 py-0.5 text-[9px] uppercase text-rose-200">
                          BOSS
                        </span>
                      ) : null}
                      {enemy.name}
                    </span>
                    <span className="text-[11px] text-rose-200">
                      {enemy.defeated ? 'NEUTRALIZED' : `${enemy.hp}/${enemy.maxHp} HP`}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                      <div
                        className={`h-full transition-all ${
                          enemy.isBoss ? 'bg-rose-500' : 'bg-amber-400'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    {!enemy.defeated && isSessionActive ? (
                      <button
                        type="button"
                        data-testid={`coop-attack-${enemy.enemyId}`}
                        disabled={!isConnected}
                        onClick={() =>
                          onSendAttack(
                            enemy.enemyId,
                            activeWeaponSpec.id,
                            activeWeaponSpec.rawDamage,
                            false,
                          )
                        }
                        className="rounded border border-rose-400/70 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-rose-100 hover:border-rose-300 disabled:opacity-45"
                      >
                        Engage
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Team Chat Panel */}
      <section
        data-testid="coop-team-chat"
        className="rounded border border-cyan-400/30 bg-veil-surface/80 p-4 font-mono text-xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
            <MessageSquare className="h-3.5 w-3.5" />
            Squad Tactical Comms
          </span>
          <span className="text-[10px] text-veil-muted">
            {chatInput.length}/{MULTIPLAYER_CHAT_MAX_LENGTH}
          </span>
        </div>

        <div
          role="log"
          aria-live="polite"
          aria-label="Squad chat messages"
          data-testid="coop-chat-messages"
          className="mt-2.5 flex max-h-40 min-h-[76px] flex-col gap-1.5 overflow-y-auto rounded border border-white/10 bg-veil-obsidian/70 p-2.5"
        >
          {coopState.chatHistory.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              No tactical transmissions yet. Coordinate targets with your squad.
            </p>
          ) : (
            coopState.chatHistory.map((msg) => (
              <div key={msg.messageId} className="text-[11px] leading-relaxed text-slate-200">
                <span className="font-bold text-cyan-300">{msg.displayName}: </span>
                <span className="break-words text-slate-100">{msg.text}</span>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleChatSubmit} className="mt-2.5 flex gap-2">
          <input
            type="text"
            aria-label="Squad chat message"
            data-testid="coop-chat-input"
            maxLength={MULTIPLAYER_CHAT_MAX_LENGTH}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={!isConnected || !isSessionActive}
            placeholder="Transmit squad message (max 240 chars)..."
            className="flex-1 rounded border border-white/15 bg-veil-charcoal/90 px-3 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            data-testid="coop-chat-send-btn"
            disabled={!isConnected || !isSessionActive || chatInput.trim().length === 0}
            className="inline-flex items-center gap-1.5 rounded border border-cyan-300/70 bg-cyan-500/20 px-3.5 py-1.5 text-xs font-bold uppercase text-cyan-100 hover:border-cyan-200 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send</span>
          </button>
        </form>
      </section>

      {/* Team Victory Overlay */}
      {coopCompletion ? (
        <section
          data-testid="coop-victory-overlay"
          className="rounded border border-emerald-400/70 bg-gradient-to-br from-emerald-950/85 via-veil-charcoal to-cyan-950/80 p-5 font-mono text-xs shadow-neon-cyan"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-400/30 pb-3">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-6 w-6 text-amber-300" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-emerald-300">
                  Operation Accomplished
                </p>
                <h3 className="font-display text-xl font-extrabold uppercase tracking-[0.14em] text-white">
                  CO-OP MISSION COMPLETED
                </h3>
              </div>
            </div>
            <span className="rounded border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 font-bold text-emerald-100">
              Team Eliminations: {coopCompletion.totalTeamEliminations}
            </span>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {coopCompletion.individualRewards.map((rw) => (
              <div
                key={rw.playerId}
                className="rounded border border-white/15 bg-veil-obsidian/70 p-3"
              >
                <p className="font-display text-sm font-bold text-white">{rw.displayName}</p>
                <p className="mt-1 text-cyan-200">
                  +{rw.xpEarned} XP • +{rw.creditsEarned} Credits
                </p>
                <p className="text-[11px] text-veil-muted">
                  DMG {rw.damageDealt} • Kills {rw.eliminations}
                  {rw.bossContributed ? ' • Boss Striker' : ''}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            {claimResult ? (
              <p
                data-testid="coop-reward-claimed-msg"
                className="font-bold text-emerald-300"
              >
                Verified Server Sync: +{claimResult.xpEarned} XP / +{claimResult.creditsEarned}{' '}
                Credits (Level {claimResult.newLevel} • Co-op Wins {claimResult.multiplayerVictories})
              </p>
            ) : !isAuthenticated ? (
              <p className="text-amber-200">
                Sign in with an Operative account in Progression to claim persistent server rewards.
              </p>
            ) : claimError ? (
              <p className="text-rose-300">{claimError}</p>
            ) : (
              <span className="text-slate-300">
                Authoritative server receipt ready for claim.
              </span>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              {isAuthenticated && !claimResult ? (
                <button
                  type="button"
                  data-testid="coop-claim-rewards-btn"
                  disabled={claimStatus === 'claiming'}
                  onClick={() => onClaimRewards(coopCompletion.sessionId)}
                  className="rounded border border-emerald-400/75 bg-emerald-500/25 px-4 py-2 font-bold uppercase tracking-wider text-emerald-100 hover:border-emerald-300 disabled:opacity-50"
                >
                  {claimStatus === 'claiming' ? 'Verifying...' : 'Claim Rewards'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onLeaveSession}
                className="rounded border border-cyan-400/55 bg-cyan-500/15 px-4 py-2 uppercase tracking-wider text-cyan-100 hover:border-cyan-200"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {/* Team Defeat Overlay */}
      {coopFailure ? (
        <section
          data-testid="coop-defeat-overlay"
          className="rounded border border-rose-500/70 bg-rose-950/75 p-5 font-mono text-xs text-rose-100"
        >
          <div className="flex items-center gap-2.5">
            <Skull className="h-6 w-6 text-rose-300" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-rose-300">
                Squad Signal Lost
              </p>
              <h3 className="font-display text-xl font-extrabold uppercase tracking-[0.14em] text-white">
                CO-OP MISSION FAILED
              </h3>
            </div>
          </div>
          <p className="mt-2.5 flex items-center gap-2 text-rose-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
            {coopFailure.reason}
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={onLeaveSession}
              className="rounded border border-rose-400/70 bg-rose-500/20 px-4 py-2 uppercase tracking-wider text-white hover:border-rose-300"
            >
              Return to Lobby
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
