import {
  API_PATHS_MULTIPLAYER,
  MULTIPLAYER_HEARTBEAT_INTERVAL_MS,
  MULTIPLAYER_MAX_RECONNECT_ATTEMPTS,
  computeReconnectBackoffMs,
  isValidMultiplayerServerEvent,
  type CoopClaimRewardResponse,
  type CoopMatchHistoryEntry,
  type MultiplayerClientEvent,
  type MultiplayerConnectionStatus,
  type MultiplayerRoomsListResponse,
  type MultiplayerServerEvent,
  type MultiplayerStatusResponse,
} from '@neon-veil/shared';
import { webConfig } from '../config/env';
import { apiClient, getApiAuthToken } from './apiClient';

export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((event: unknown) => void) | null;
  onmessage: ((event: { data: string }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: ((event: { code?: number; reason?: string }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type WebSocketFactory = (url: string) => WebSocketLike;

export interface ConnectionStateSnapshot {
  status: MultiplayerConnectionStatus;
  reconnectAttempt: number;
  errorMessage: string | null;
}

export type ConnectionStateListener = (snapshot: ConnectionStateSnapshot) => void;
export type ServerEventListener = (event: MultiplayerServerEvent) => void;

const WS_READY_CONNECTING = 0;
const WS_READY_OPEN = 1;

export function buildMultiplayerWsUrl(
  token?: string | null,
  callsign?: string,
  baseOverride?: string,
): string {
  const configuredWs = (baseOverride ?? webConfig.wsBaseUrl ?? '').trim().replace(/\/+$/, '');
  const baseHttp = (configuredWs || webConfig.apiBaseUrl).replace(/\/+$/, '');

  let resolvedHttpOrWs = baseHttp;
  if (resolvedHttpOrWs.startsWith('/')) {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'http://127.0.0.1:8000';
    resolvedHttpOrWs = `${origin}${resolvedHttpOrWs}`;
  }

  const wsBase = resolvedHttpOrWs.startsWith('https://')
    ? `wss://${resolvedHttpOrWs.slice('https://'.length)}`
    : resolvedHttpOrWs.startsWith('http://')
      ? `ws://${resolvedHttpOrWs.slice('http://'.length)}`
      : resolvedHttpOrWs;

  const url = new URL(`${wsBase}${API_PATHS_MULTIPLAYER.ws}`);
  if (token) {
    url.searchParams.set('token', token);
  } else if (callsign && callsign.trim().length > 0) {
    url.searchParams.set('callsign', callsign.trim().slice(0, 28));
  }
  return url.toString();
}

export async function fetchMultiplayerStatus(): Promise<MultiplayerStatusResponse> {
  const response = await apiClient.get<MultiplayerStatusResponse>(API_PATHS_MULTIPLAYER.status);
  return response.data;
}

export async function fetchMultiplayerRooms(): Promise<MultiplayerRoomsListResponse> {
  const response = await apiClient.get<MultiplayerRoomsListResponse>(API_PATHS_MULTIPLAYER.rooms);
  return response.data;
}

export async function claimCoopRewardOnBackend(
  sessionId: string,
): Promise<CoopClaimRewardResponse> {
  const response = await apiClient.post<CoopClaimRewardResponse>(
    API_PATHS_MULTIPLAYER.claimReward,
    { session_id: sessionId },
  );
  return response.data;
}

export async function fetchCoopMatchHistory(): Promise<{ entries: CoopMatchHistoryEntry[] }> {
  const response = await apiClient.get<{ entries: CoopMatchHistoryEntry[] }>(
    API_PATHS_MULTIPLAYER.history,
  );
  return response.data;
}

/**
 * Reusable WebSocket multiplayer connection manager supporting authenticated/guest
 * sessions, heartbeat ping/pong, exponential backoff reconnects, duplicate-socket
 * protection, and deterministic teardown.
 */
export class MultiplayerConnectionManager {
  private readonly wsFactory: WebSocketFactory;
  private socket: WebSocketLike | null = null;
  private status: MultiplayerConnectionStatus = 'disconnected';
  private reconnectAttempt = 0;
  private errorMessage: string | null = null;
  private intentionalClose = false;
  private activeCallsign = '';
  private activeToken: string | null = null;

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly stateListeners = new Set<ConnectionStateListener>();
  private readonly eventListeners = new Set<ServerEventListener>();

  constructor(wsFactory?: WebSocketFactory) {
    this.wsFactory =
      wsFactory ??
      ((url: string) => {
        if (typeof WebSocket === 'undefined') {
          throw new Error('WebSocket transport is unavailable in this environment.');
        }
        return new WebSocket(url) as unknown as WebSocketLike;
      });
  }

  public getStatus(): ConnectionStateSnapshot {
    return {
      status: this.status,
      reconnectAttempt: this.reconnectAttempt,
      errorMessage: this.errorMessage,
    };
  }

  public onStatusChange(listener: ConnectionStateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public onEvent(listener: ServerEventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public connect(options?: { callsign?: string; token?: string | null }): void {
    // Prevent duplicate connections if a socket is already connecting or open.
    if (
      this.socket &&
      (this.socket.readyState === WS_READY_CONNECTING ||
        this.socket.readyState === WS_READY_OPEN)
    ) {
      return;
    }

    this.clearTimers();
    this.intentionalClose = false;
    this.activeCallsign = options?.callsign ?? this.activeCallsign;
    this.activeToken = options?.token !== undefined ? options.token : getApiAuthToken();
    this.updateState(
      this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting',
      this.reconnectAttempt,
      null,
    );

    const url = buildMultiplayerWsUrl(this.activeToken, this.activeCallsign);
    try {
      const ws = this.wsFactory(url);
      this.socket = ws;

      ws.onopen = () => {
        this.reconnectAttempt = 0;
        this.updateState('connected', 0, null);
        this.startHeartbeat();
      };

      ws.onmessage = (messageEvent) => {
        try {
          const parsed: unknown = JSON.parse(messageEvent.data);
          if (isValidMultiplayerServerEvent(parsed)) {
            for (const listener of this.eventListeners) {
              listener(parsed);
            }
          }
        } catch {
          this.updateState(this.status, this.reconnectAttempt, 'Received malformed server payload.');
        }
      };

      ws.onerror = () => {
        if (!this.intentionalClose) {
          this.errorMessage = 'Multiplayer uplink interrupted.';
        }
      };

      ws.onclose = (closeEvent) => {
        this.stopHeartbeat();
        if (this.socket === ws) {
          this.socket = null;
        }
        if (this.intentionalClose) {
          this.reconnectAttempt = 0;
          this.updateState('disconnected', 0, null);
          return;
        }
        if (closeEvent?.code === 4401) {
          this.updateState(
            'error',
            0,
            closeEvent.reason || 'Authentication token rejected by multiplayer hub.',
          );
          return;
        }
        this.scheduleReconnect(closeEvent?.reason || 'Connection closed unexpectedly.');
      };
    } catch (error) {
      this.socket = null;
      const msg =
        error instanceof Error ? error.message : 'Unable to establish multiplayer WebSocket.';
      this.updateState('error', this.reconnectAttempt, msg);
    }
  }

  public send(event: MultiplayerClientEvent): boolean {
    if (!this.socket || this.socket.readyState !== WS_READY_OPEN) {
      return false;
    }
    this.socket.send(JSON.stringify(event));
    return true;
  }

  public sendPing(): boolean {
    return this.send({ type: 'ping', timestamp: Date.now() });
  }

  public retry(): void {
    this.reconnectAttempt = 0;
    this.errorMessage = null;
    this.disconnect();
    this.connect({ callsign: this.activeCallsign, token: this.activeToken });
  }

  public disconnect(): void {
    this.intentionalClose = true;
    this.clearTimers();
    const active = this.socket;
    this.socket = null;
    if (active) {
      try {
        active.close(1000, 'Client disconnected');
      } catch {
        // Ignore close errors on already-disposed sockets.
      }
    }
    this.reconnectAttempt = 0;
    this.updateState('disconnected', 0, null);
  }

  private scheduleReconnect(reason: string): void {
    if (this.reconnectAttempt >= MULTIPLAYER_MAX_RECONNECT_ATTEMPTS) {
      this.updateState(
        'error',
        this.reconnectAttempt,
        `${reason} Maximum reconnect attempts reached.`,
      );
      return;
    }

    const delayMs = computeReconnectBackoffMs(this.reconnectAttempt);
    this.reconnectAttempt += 1;
    this.updateState(
      'reconnecting',
      this.reconnectAttempt,
      `${reason} Reconnecting in ${Math.round(delayMs / 1000)}s...`,
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.intentionalClose) {
        this.connect({ callsign: this.activeCallsign, token: this.activeToken });
      }
    }, delayMs);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      this.sendPing();
    }, MULTIPLAYER_HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private updateState(
    status: MultiplayerConnectionStatus,
    reconnectAttempt: number,
    errorMessage: string | null,
  ): void {
    this.status = status;
    this.reconnectAttempt = reconnectAttempt;
    this.errorMessage = errorMessage;
    const snap = this.getStatus();
    for (const listener of this.stateListeners) {
      listener(snap);
    }
  }
}

export const multiplayerManager = new MultiplayerConnectionManager();
