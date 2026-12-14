import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Crown,
  History,
  LogOut,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Shield,
  Users,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ENVIRONMENT_CATALOG,
  ENVIRONMENT_IDS,
  GAME_IDENTITY,
  MULTIPLAYER_MAX_CAPACITY,
  MULTIPLAYER_MIN_CAPACITY,
  getMissionsForEnvironment,
  getWorldMissionMeta,
  type EnvironmentId,
  type MultiplayerConnectionStatus,
} from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { CoopHudOverlay } from '../features/multiplayer/CoopHudOverlay';
import {
  applyServerEvent,
  claimCoopSessionReward,
  clearCoopNotification,
  clearMultiplayerError,
  loadCoopMatchHistory,
  setConnectionSnapshot,
} from '../features/multiplayer/multiplayerSlice';
import { useAppDispatch, useAppSelector } from '../hooks/storeHooks';
import { audioFeedback } from '../services/audioFeedback';
import {
  MultiplayerConnectionManager,
  multiplayerManager,
} from '../services/multiplayerConnectionManager';

interface MultiplayerLobbyPageProps {
  connectionManager?: MultiplayerConnectionManager;
  autoConnect?: boolean;
}

const STATUS_BADGE: Record<
  MultiplayerConnectionStatus,
  { label: string; badgeClass: string }
> = {
  connected: {
    label: 'UPLINK ONLINE',
    badgeClass: 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200',
  },
  connecting: {
    label: 'CONNECTING...',
    badgeClass: 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200',
  },
  reconnecting: {
    label: 'RECONNECTING',
    badgeClass: 'border-amber-400/60 bg-amber-500/15 text-amber-200',
  },
  error: {
    label: 'UPLINK ERROR',
    badgeClass: 'border-rose-500/65 bg-rose-500/20 text-rose-200',
  },
  disconnected: {
    label: 'OFFLINE',
    badgeClass: 'border-white/20 bg-slate-800/70 text-slate-300',
  },
};

/**
 * Cyberpunk Squad Lobby & Matchmaking Hub (`/multiplayer`) backed by the
 * FastAPI WebSocket multiplayer hub.
 */
export function MultiplayerLobbyPage({
  connectionManager = multiplayerManager,
  autoConnect = true,
}: MultiplayerLobbyPageProps) {
  const dispatch = useAppDispatch();
  const mp = useAppSelector((state) => state.multiplayer);
  const progression = useAppSelector((state) => state.progression);

  const [callsign, setCallsign] = useState(
    progression.authUser?.username ?? 'Operative-01',
  );
  const [roomName, setRoomName] = useState('Aethelgard Vanguard');
  const [environmentId, setEnvironmentId] = useState<EnvironmentId>('neon_city');
  const availableMissions = useMemo(
    () => getMissionsForEnvironment(environmentId),
    [environmentId],
  );
  const [missionId, setMissionId] = useState<string>(availableMissions[0]?.id ?? 'mission-01-signal-breach');
  const [capacity, setCapacity] = useState<number>(4);

  useEffect(() => {
    const first = availableMissions[0];
    if (first && !availableMissions.some((m) => m.id === missionId)) {
      setMissionId(first.id);
    }
  }, [availableMissions, missionId]);

  useEffect(() => {
    const offStatus = connectionManager.onStatusChange((snap) => {
      dispatch(setConnectionSnapshot(snap));
    });
    const offEvent = connectionManager.onEvent((event) => {
      dispatch(applyServerEvent(event));
    });

    if (autoConnect) {
      connectionManager.connect({
        callsign: progression.authUser?.username ?? callsign,
      });
    }

    return () => {
      offStatus();
      offEvent();
      connectionManager.disconnect();
    };
    // Subscribe cleanly once for this screen lifecycle and tear down socket on exit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionManager, dispatch, autoConnect]);

  useEffect(() => {
    if (progression.authUser) {
      void dispatch(loadCoopMatchHistory());
    }
  }, [dispatch, progression.authUser]);

  const activeRoomId = mp.currentRoom?.roomId ?? mp.coopState?.roomId ?? null;

  const handleSendPlayerSync = useCallback(
    (payload: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      angleRad: number;
      animState: 'idle' | 'moving';
      hp?: number;
      maxHp?: number;
    }) => {
      if (!activeRoomId) {
        return;
      }
      connectionManager.send({
        type: 'player_sync',
        payload: {
          roomId: activeRoomId,
          ...payload,
        },
      });
    },
    [activeRoomId, connectionManager],
  );

  const handleSendAttack = useCallback(
    (targetId: string, weaponId: string, rawDamage: number, isCritical: boolean) => {
      if (!activeRoomId) {
        return;
      }
      audioFeedback.triggerConfirm();
      connectionManager.send({
        type: 'coop_attack',
        payload: {
          roomId: activeRoomId,
          targetId,
          weaponId,
          rawDamage,
          isCritical,
        },
      });
    },
    [activeRoomId, connectionManager],
  );

  const handleSendObjectiveAction = useCallback(
    (
      actionType: 'collect_item' | 'activate_point' | 'reach_zone',
      targetId: string,
    ) => {
      if (!activeRoomId) {
        return;
      }
      audioFeedback.triggerConfirm();
      connectionManager.send({
        type: 'coop_objective_action',
        payload: {
          roomId: activeRoomId,
          actionType,
          targetId,
        },
      });
    },
    [activeRoomId, connectionManager],
  );

  const handleSendChat = useCallback(
    (text: string) => {
      if (!activeRoomId) {
        return;
      }
      connectionManager.send({
        type: 'team_chat',
        payload: {
          roomId: activeRoomId,
          text,
        },
      });
    },
    [activeRoomId, connectionManager],
  );

  const handleClaimCoopRewards = useCallback(
    (sessionId: string) => {
      audioFeedback.triggerConfirm();
      void dispatch(claimCoopSessionReward(sessionId)).then(() => {
        if (progression.authUser) {
          void dispatch(loadCoopMatchHistory());
        }
      });
    },
    [dispatch, progression.authUser],
  );

  const isConnected = mp.connectionStatus === 'connected';
  const statusMeta = STATUS_BADGE[mp.connectionStatus];
  const combinedError = mp.connectionError || mp.serverError;
  const localMember = mp.currentRoom?.players.find(
    (p) => p.playerId === mp.localPlayer?.playerId,
  );
  const isHost = Boolean(
    mp.currentRoom &&
      mp.localPlayer &&
      mp.currentRoom.hostPlayerId === mp.localPlayer.playerId,
  );
  const allPlayersReady = Boolean(
    mp.currentRoom &&
      mp.currentRoom.players.length > 0 &&
      mp.currentRoom.players.every((p) => p.isReady),
  );

  const handleConnectOrRetry = () => {
    audioFeedback.triggerConfirm();
    dispatch(clearMultiplayerError());
    if (mp.connectionStatus === 'error' || mp.connectionStatus === 'reconnecting') {
      connectionManager.retry();
    } else {
      connectionManager.connect({
        callsign: progression.authUser?.username ?? callsign,
      });
    }
  };

  const handleDisconnect = () => {
    audioFeedback.triggerConfirm();
    connectionManager.disconnect();
  };

  const handleCreateRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!isConnected) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'create_room',
      payload: {
        name: roomName,
        environmentId,
        missionId,
        capacity,
      },
    });
  };

  const handleQuickMatch = () => {
    if (!isConnected) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'quick_match',
      payload: {
        preferredEnvironmentId: environmentId,
        preferredMissionId: missionId,
        preferredCapacity: capacity,
      },
    });
  };

  const handleJoinRoom = (targetRoomId: string) => {
    if (!isConnected) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'join_room',
      payload: { roomId: targetRoomId },
    });
  };

  const handleLeaveRoom = () => {
    if (!mp.currentRoom) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'leave_room',
      payload: { roomId: mp.currentRoom.roomId },
    });
  };

  const handleToggleReady = () => {
    if (!mp.currentRoom || !localMember) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'set_ready',
      payload: {
        roomId: mp.currentRoom.roomId,
        isReady: !localMember.isReady,
      },
    });
  };

  const handleStartSession = () => {
    if (!mp.currentRoom || !isHost) {
      return;
    }
    audioFeedback.triggerConfirm();
    connectionManager.send({
      type: 'start_session',
      payload: { roomId: mp.currentRoom.roomId },
    });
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

          <div className="flex items-center gap-2.5 font-mono text-[11px]">
            <span
              data-testid="mp-connection-status"
              className={`inline-flex items-center gap-1.5 rounded border px-3 py-1 uppercase tracking-wider ${statusMeta.badgeClass}`}
            >
              {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              <span>{statusMeta.label}</span>
              {mp.connectionStatus === 'reconnecting' && mp.reconnectAttempt > 0
                ? ` (#${mp.reconnectAttempt})`
                : null}
            </span>
            {isConnected && mp.latencyMs !== null ? (
              <span className="rounded border border-white/10 bg-veil-charcoal/80 px-2.5 py-1 text-cyan-300">
                {mp.latencyMs}ms
              </span>
            ) : null}
          </div>
        </>
      }
    >
      <div className="nv-screen-enter mx-auto flex w-full max-w-6xl flex-col gap-5 py-4">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-veil-cyan">
              {GAME_IDENTITY.shortTitle} // Squad Relay Network
            </p>
            <h1 className="nv-title-glow mt-1 font-display text-3xl font-extrabold uppercase tracking-[0.16em] text-white sm:text-4xl">
              MULTIPLAYER LOBBY
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
            {!progression.authUser ? (
              <input
                type="text"
                aria-label="Operative Callsign"
                value={callsign}
                maxLength={28}
                disabled={isConnected}
                onChange={(e) => setCallsign(e.target.value)}
                placeholder="Callsign"
                className="w-40 rounded border border-white/15 bg-veil-surface/90 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none disabled:opacity-60"
              />
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded border border-purple-400/40 bg-purple-950/50 px-3 py-2 text-purple-200">
                <Shield className="h-3.5 w-3.5" />
                {progression.authUser.username} (Verified)
              </span>
            )}

            {isConnected ? (
              <button
                type="button"
                data-testid="mp-disconnect-btn"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 rounded border border-rose-400/50 bg-rose-500/15 px-3.5 py-2 uppercase tracking-wider text-rose-200 transition-colors hover:border-rose-300"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span>Disconnect</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="mp-connect-btn"
                onClick={handleConnectOrRetry}
                className="inline-flex items-center gap-1.5 rounded border border-cyan-300/75 bg-cyan-500/20 px-4 py-2 font-bold uppercase tracking-wider text-white shadow-neon-cyan transition-all hover:border-cyan-200"
              >
                <RefreshCw className="h-3.5 w-3.5 text-veil-cyan" />
                <span>
                  {mp.connectionStatus === 'error' ? 'Retry Uplink' : 'Connect'}
                </span>
              </button>
            )}
          </div>
        </header>

        {combinedError ? (
          <div
            role="alert"
            data-testid="mp-error-banner"
            className="flex flex-wrap items-center justify-between gap-3 rounded border border-rose-500/60 bg-rose-950/60 px-4 py-3 font-mono text-xs text-rose-100"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{combinedError}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="mp-retry-btn"
                onClick={handleConnectOrRetry}
                className="rounded border border-cyan-300/65 bg-cyan-500/20 px-3 py-1 uppercase tracking-wider text-cyan-100 hover:border-cyan-200"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => dispatch(clearMultiplayerError())}
                className="rounded border border-white/20 px-2.5 py-1 text-slate-300 hover:border-white/40"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
          {/* Left / Main Area: Active Room Waiting Lobby OR Matchmaking & Room Browser */}
          <div className="flex flex-col gap-5">
            {mp.currentRoom ? (
              <section
                data-testid="mp-waiting-lobby"
                className="nv-chamfer-panel border border-cyan-400/45 bg-veil-charcoal/90 p-5 shadow-neon-cyan backdrop-blur-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-cyan-300">
                      <Radio className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Room ID: {mp.currentRoom.roomId}</span>
                      <span>//</span>
                      <span>{mp.currentRoom.sessionState.toUpperCase()}</span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.14em] text-white">
                      {mp.currentRoom.name}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-purple-200">
                      {ENVIRONMENT_CATALOG[mp.currentRoom.environmentId]?.name ??
                        mp.currentRoom.environmentId}{' '}
                      • {getWorldMissionMeta(mp.currentRoom.missionId).title}
                    </p>
                  </div>

                  <div className="text-right font-mono text-xs">
                    <span className="rounded border border-cyan-400/40 bg-cyan-950/50 px-3 py-1.5 text-cyan-200">
                      Squad: {mp.currentRoom.playerCount} / {mp.currentRoom.capacity}
                    </span>
                  </div>
                </div>

                {mp.activeSession ? (
                  <div
                    data-testid="mp-session-started-banner"
                    className="mt-4 rounded border border-emerald-400/55 bg-emerald-950/50 p-4 font-mono text-xs text-emerald-100"
                  >
                    <p className="font-bold uppercase tracking-wider text-emerald-300">
                      Session Synchronized // ID {mp.activeSession.sessionId}
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-100/85">
                      Cooperative mission live on{' '}
                      {getWorldMissionMeta(mp.activeSession.room.missionId).title}.
                      Server-authoritative vitals, objectives, combat, and team comms are active.
                    </p>
                  </div>
                ) : null}

                {mp.coopState ? (
                  <CoopHudOverlay
                    coopState={mp.coopState}
                    localPlayerId={mp.localPlayer?.playerId ?? null}
                    connectionStatus={mp.connectionStatus}
                    coopCompletion={mp.coopCompletion}
                    coopFailure={mp.coopFailure}
                    coopNotification={mp.coopNotification}
                    claimStatus={mp.claimStatus}
                    claimResult={mp.claimResult}
                    claimError={mp.claimError}
                    isAuthenticated={Boolean(progression.authUser)}
                    totalXp={progression.totalXp}
                    skills={progression.skillLevels}
                    equippedLoadout={progression.equippedLoadout}
                    weaponUpgrades={progression.weaponUpgrades}
                    onDismissNotification={() => dispatch(clearCoopNotification())}
                    onSendPlayerSync={handleSendPlayerSync}
                    onSendAttack={handleSendAttack}
                    onSendObjectiveAction={handleSendObjectiveAction}
                    onSendChat={handleSendChat}
                    onClaimRewards={handleClaimCoopRewards}
                    onLeaveSession={handleLeaveRoom}
                  />
                ) : (
                  /* Player Slots Grid */
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: mp.currentRoom.capacity }).map((_, slotIdx) => {
                    const occupant = mp.currentRoom?.players[slotIdx];
                    if (!occupant) {
                      return (
                        <div
                          key={`empty-slot-${slotIdx}`}
                          data-testid={`mp-player-slot-${slotIdx}`}
                          className="flex min-h-[82px] items-center justify-center rounded border border-dashed border-white/15 bg-veil-surface/40 p-3 font-mono text-[11px] uppercase tracking-wider text-slate-500"
                        >
                          Slot {slotIdx + 1} // Awaiting Operative
                        </div>
                      );
                    }

                    const isSelf = occupant.playerId === mp.localPlayer?.playerId;
                    return (
                      <div
                        key={occupant.playerId}
                        data-testid={`mp-player-slot-${slotIdx}`}
                        className={`flex min-h-[82px] flex-col justify-between rounded border p-3.5 ${
                          occupant.isReady
                            ? 'border-emerald-400/60 bg-emerald-950/30'
                            : 'border-cyan-400/35 bg-veil-surface/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider text-white">
                            {occupant.isHost ? (
                              <Crown className="h-3.5 w-3.5 text-amber-300" />
                            ) : null}
                            {occupant.displayName}
                            {isSelf ? (
                              <span className="font-mono text-[10px] text-cyan-300">(YOU)</span>
                            ) : null}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                              occupant.isReady
                                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                                : 'border-white/15 bg-slate-800/75 text-slate-300'
                            }`}
                          >
                            {occupant.isReady ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Circle className="h-3 w-3" />
                            )}
                            {occupant.isReady ? 'Ready' : 'Standby'}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-veil-muted">
                          <span>{occupant.isAuthenticated ? 'Verified Account' : 'Guest Link'}</span>
                          <span>LVL {occupant.level}</span>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                )}

                {/* Lobby Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    data-testid="mp-leave-room-btn"
                    onClick={handleLeaveRoom}
                    className="inline-flex items-center gap-2 rounded border border-rose-400/50 bg-rose-500/15 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-rose-200 transition-colors hover:border-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Leave Room</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-3">
                    {mp.currentRoom.status === 'waiting' ? (
                      <button
                        type="button"
                        data-testid="mp-ready-toggle-btn"
                        onClick={handleToggleReady}
                        className={`inline-flex items-center gap-2 rounded border px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                          localMember?.isReady
                            ? 'border-emerald-400/70 bg-emerald-500/25 text-emerald-100'
                            : 'border-cyan-300/75 bg-cyan-500/20 text-white shadow-neon-cyan'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{localMember?.isReady ? 'Cancel Ready' : 'Mark Ready'}</span>
                      </button>
                    ) : null}

                    {isHost && mp.currentRoom.status === 'waiting' ? (
                      <button
                        type="button"
                        data-testid="mp-start-session-btn"
                        disabled={!allPlayersReady}
                        onClick={handleStartSession}
                        className="inline-flex items-center gap-2 rounded border border-purple-400/75 bg-gradient-to-r from-purple-500/30 to-cyan-500/30 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-white shadow-neon-violet transition-all hover:border-purple-300 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Play className="h-4 w-4 text-veil-cyan" />
                        <span>Launch Session</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : (
              <>
                {/* Quick Match & Create Room Controls */}
                <section className="nv-chamfer-panel border border-cyan-400/30 bg-veil-charcoal/85 p-5 backdrop-blur-md">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-veil-cyan">
                        Automated Matchmaker
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold uppercase tracking-[0.14em] text-white">
                        QUICK MATCH OR HOST SQUAD
                      </h2>
                    </div>

                    <button
                      type="button"
                      data-testid="mp-quick-match-btn"
                      disabled={!isConnected}
                      onClick={handleQuickMatch}
                      className="inline-flex items-center gap-2 rounded border border-cyan-300/75 bg-gradient-to-r from-cyan-500/25 to-purple-500/25 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-[0.16em] text-white shadow-neon-cyan transition-all hover:border-cyan-200 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Zap className="h-4 w-4 text-veil-cyan" />
                      <span>Quick Match</span>
                    </button>
                  </div>

                  <form onSubmit={handleCreateRoom} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="mp-room-name"
                        className="block font-mono text-[10px] uppercase tracking-wider text-veil-muted"
                      >
                        Squad Room Name
                      </label>
                      <input
                        id="mp-room-name"
                        type="text"
                        maxLength={40}
                        required
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        className="mt-1 w-full rounded border border-white/15 bg-veil-surface/85 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="mp-env-select"
                        className="block font-mono text-[10px] uppercase tracking-wider text-veil-muted"
                      >
                        Sector
                      </label>
                      <select
                        id="mp-env-select"
                        value={environmentId}
                        onChange={(e) => setEnvironmentId(e.target.value as EnvironmentId)}
                        className="mt-1 w-full rounded border border-white/15 bg-veil-surface/85 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {ENVIRONMENT_IDS.map((envId) => (
                          <option key={envId} value={envId}>
                            {ENVIRONMENT_CATALOG[envId].name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="mp-mission-select"
                        className="block font-mono text-[10px] uppercase tracking-wider text-veil-muted"
                      >
                        Target Operation
                      </label>
                      <select
                        id="mp-mission-select"
                        value={missionId}
                        onChange={(e) => setMissionId(e.target.value)}
                        className="mt-1 w-full rounded border border-white/15 bg-veil-surface/85 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        {availableMissions.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="mp-capacity-select"
                        className="block font-mono text-[10px] uppercase tracking-wider text-veil-muted"
                      >
                        Squad Capacity ({MULTIPLAYER_MIN_CAPACITY}–{MULTIPLAYER_MAX_CAPACITY})
                      </label>
                      <select
                        id="mp-capacity-select"
                        value={capacity}
                        onChange={(e) => setCapacity(Number(e.target.value))}
                        className="mt-1 w-full rounded border border-white/15 bg-veil-surface/85 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value={2}>2 Operatives</option>
                        <option value={3}>3 Operatives</option>
                        <option value={4}>4 Operatives</option>
                      </select>
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        data-testid="mp-create-room-btn"
                        disabled={!isConnected}
                        className="inline-flex w-full items-center justify-center gap-2 rounded border border-purple-400/70 bg-purple-500/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-purple-100 transition-colors hover:border-purple-300 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Create Room</span>
                      </button>
                    </div>
                  </form>
                </section>

                {/* Available Rooms Browser */}
                <section className="nv-chamfer-panel border border-purple-400/30 bg-veil-charcoal/85 p-5 backdrop-blur-md">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h2 className="font-display text-lg font-bold uppercase tracking-[0.14em] text-white">
                      AVAILABLE SQUAD ROOMS ({mp.rooms.length})
                    </h2>
                    <button
                      type="button"
                      disabled={!isConnected}
                      onClick={() => connectionManager.send({ type: 'list_rooms' })}
                      className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-veil-surface/80 px-3 py-1 font-mono text-[11px] uppercase text-cyan-200 hover:border-cyan-300 disabled:opacity-45"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Refresh</span>
                    </button>
                  </div>

                  <div data-testid="mp-rooms-list" className="mt-3.5 flex flex-col gap-3">
                    {mp.rooms.length === 0 ? (
                      <p className="rounded border border-dashed border-white/15 bg-veil-surface/45 px-4 py-6 text-center font-mono text-xs text-veil-muted">
                        No active rooms reported by the WebSocket relay. Create a room or launch
                        Quick Match.
                      </p>
                    ) : (
                      mp.rooms.map((room) => {
                        const isFull = room.playerCount >= room.capacity;
                        const joinable = isConnected && room.status === 'waiting' && !isFull;

                        return (
                          <div
                            key={room.roomId}
                            data-testid={`mp-room-card-${room.roomId}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded border border-white/15 bg-veil-surface/75 p-4"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                                <span
                                  className={`rounded border px-1.5 py-0.5 ${
                                    room.status === 'waiting'
                                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                                      : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                                  }`}
                                >
                                  {room.status === 'waiting' ? 'Open Lobby' : 'In Progress'}
                                </span>
                                <span className="text-veil-muted">
                                  {ENVIRONMENT_CATALOG[room.environmentId]?.name ??
                                    room.environmentId}
                                </span>
                              </div>
                              <h3 className="mt-1 font-display text-base font-bold uppercase tracking-wider text-white">
                                {room.name}
                              </h3>
                              <p className="font-mono text-[11px] text-purple-200">
                                {getWorldMissionMeta(room.missionId).title}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs text-cyan-200">
                                {room.playerCount}/{room.capacity}
                              </span>
                              <button
                                type="button"
                                data-testid={`mp-join-room-${room.roomId}`}
                                disabled={!joinable}
                                onClick={() => handleJoinRoom(room.roomId)}
                                className="rounded border border-cyan-300/70 bg-cyan-500/20 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white transition-all hover:border-cyan-200 disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                {isFull ? 'Full' : room.status === 'waiting' ? 'Join' : 'Closed'}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              </>
            )}
          </div>

          {/* Right Column: Live Presence & Network Telemetry */}
          <aside className="flex flex-col gap-4">
            <section className="nv-chamfer-panel border border-white/15 bg-veil-charcoal/85 p-5 backdrop-blur-md">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                <Users className="h-4 w-4" />
                <span>Live Network Presence</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-xs">
                <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
                  <p className="text-[10px] uppercase text-veil-muted">Online Operatives</p>
                  <p data-testid="mp-online-count" className="mt-1 text-lg font-bold text-cyan-200">
                    {mp.presence.onlinePlayers}
                  </p>
                </div>
                <div className="rounded border border-white/10 bg-veil-surface/75 p-3">
                  <p className="text-[10px] uppercase text-veil-muted">Active Rooms</p>
                  <p data-testid="mp-active-rooms-count" className="mt-1 text-lg font-bold text-purple-200">
                    {mp.presence.activeRooms}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-veil-muted">
                  Connected Operatives ({mp.presence.players.length})
                </p>
                {mp.presence.players.length === 0 ? (
                  <p className="font-mono text-xs text-slate-400">
                    {isConnected
                      ? 'Only your uplink is active.'
                      : 'Connect to view live operatives.'}
                  </p>
                ) : (
                  <ul className="space-y-1.5 font-mono text-xs">
                    {mp.presence.players.map((entry) => (
                      <li
                        key={entry.playerId}
                        className="flex items-center justify-between rounded border border-white/10 bg-veil-surface/60 px-3 py-2"
                      >
                        <span className="truncate text-slate-100">{entry.displayName}</span>
                        <span className="shrink-0 text-[10px] uppercase text-cyan-300">
                          {entry.status.replace('_', ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {progression.authUser ? (
              <section
                data-testid="mp-match-history"
                className="nv-chamfer-panel border border-purple-400/25 bg-veil-charcoal/85 p-5 backdrop-blur-md"
              >
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-purple-300">
                  <History className="h-4 w-4" />
                  <span>Co-op Match History</span>
                </div>
                <div className="mt-3 space-y-2 font-mono text-xs">
                  {mp.historyLoading ? (
                    <p className="text-slate-400">Loading tactical log...</p>
                  ) : mp.matchHistory.length === 0 ? (
                    <p className="text-slate-400">No verified co-op clears recorded yet.</p>
                  ) : (
                    mp.matchHistory.slice(0, 5).map((entry) => (
                      <div
                        key={entry.sessionId}
                        className="rounded border border-white/10 bg-veil-surface/70 px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-slate-100">
                          <span className="truncate font-bold">
                            {getWorldMissionMeta(entry.missionId).title}
                          </span>
                          <span className="shrink-0 text-emerald-300">+{entry.xpEarned} XP</span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-veil-muted">
                          DMG {entry.damageDealt} • Kills {entry.eliminations} • +{entry.creditsEarned} Cr
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            ) : null}
          </aside>
        </div>
      </div>
    </GameViewportLayout>
  );
}
