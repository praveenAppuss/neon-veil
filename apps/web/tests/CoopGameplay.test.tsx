import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoopSessionSnapshot } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import {
  DEFAULT_PROGRESSION,
  loginAndSyncProgression,
} from '../src/features/progression/progressionSlice';
import { MultiplayerLobbyPage } from '../src/pages/MultiplayerLobbyPage';
import {
  MultiplayerConnectionManager,
  type WebSocketLike,
} from '../src/services/multiplayerConnectionManager';
import { apiClient } from '../src/services/apiClient';

class MockWebSocket implements WebSocketLike {
  public readyState = 0;
  public onopen: ((event: unknown) => void) | null = null;
  public onmessage: ((event: { data: string }) => void) | null = null;
  public onerror: ((event: unknown) => void) | null = null;
  public onclose: ((event: { code?: number; reason?: string }) => void) | null = null;
  public readonly sentMessages: string[] = [];

  constructor(public readonly url: string) {}

  public send(data: string): void {
    this.sentMessages.push(data);
  }

  public close(code?: number, reason?: string): void {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }

  public simulateOpen(): void {
    this.readyState = 1;
    this.onopen?.({});
  }

  public simulateServerEvent(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  public simulateUnexpectedDrop(code = 1006, reason = 'Socket drop'): void {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }
}

function buildSampleCoopSnapshot(roomId = 'room-coop-01', sessionId = 'coop-sess-01'): CoopSessionSnapshot {
  return {
    sessionId,
    roomId,
    missionId: 'mission-03-relay-defense',
    environmentId: 'underground_sector',
    status: 'active',
    waveNumber: 1,
    totalWaves: 2,
    players: [
      {
        playerId: 'user:7',
        displayName: 'Vesper',
        avatarLabel: 'VE',
        isHost: true,
        connected: true,
        x: 240,
        y: 800,
        vx: 0,
        vy: 0,
        angleRad: 0,
        animState: 'idle',
        hp: 100,
        maxHp: 100,
        isDead: false,
        damageDealt: 0,
        kills: 0,
      },
      {
        playerId: 'guest:ally',
        displayName: 'Kaelen',
        avatarLabel: 'KA',
        isHost: false,
        connected: true,
        x: 310,
        y: 820,
        vx: 40,
        vy: 0,
        angleRad: 0.4,
        animState: 'moving',
        hp: 90,
        maxHp: 100,
        isDead: false,
        damageDealt: 0,
        kills: 0,
      },
    ],
    enemies: [
      {
        enemyId: 'enemy-1',
        archetype: 'cyber_soldier',
        isBoss: false,
        name: 'Cyber Soldier #1',
        x: 700,
        y: 800,
        hp: 60,
        maxHp: 60,
        defeated: false,
      },
    ],
    objectives: [
      {
        id: 'obj-elim',
        type: 'eliminate',
        label: 'Eliminate Rogue Units',
        current: 0,
        target: 1,
        completed: false,
      },
      {
        id: 'obj-relay',
        type: 'activate_points',
        label: 'Activate Defense Relay',
        current: 0,
        target: 1,
        completed: false,
      },
    ],
    chatHistory: [],
    startedAt: '2026-12-14T12:00:00Z',
  };
}

describe('Stage 15 Cooperative Gameplay HUD, Sync, Combat & Rewards', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('synchronizes teammates, shared combat, objectives, HTML-safe team chat, reconnection, and victory reward claims', async () => {
    const sockets: MockWebSocket[] = [];
    const manager = new MultiplayerConnectionManager((url) => {
      const ws = new MockWebSocket(url);
      sockets.push(ws);
      return ws;
    });

    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        sessionId: 'coop-sess-01',
        claimed: true,
        xpEarned: 185,
        creditsEarned: 90,
        newTotalXp: 485,
        newLevel: 3,
        multiplayerVictories: 1,
      },
    });
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { entries: [] } });

    const store = createAppStore();
    store.dispatch(
      loginAndSyncProgression.fulfilled(
        {
          user: {
            id: 7,
            username: 'Vesper',
            email: 'vesper@neonveil.io',
          },
          snapshot: {
            ...DEFAULT_PROGRESSION,
            totalXp: 300,
            level: 2,
          },
        },
        'req-test-login',
        { username: 'Vesper', password: 'secret' },
      ),
    );

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/multiplayer']}>
          <Routes>
            <Route
              path="/multiplayer"
              element={<MultiplayerLobbyPage connectionManager={manager} />}
            />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const ws = sockets[0];
    const coopSnapshot = buildSampleCoopSnapshot();
    const activeRoom = {
      roomId: coopSnapshot.roomId,
      name: 'Underground Raid',
      hostPlayerId: 'user:7',
      environmentId: coopSnapshot.environmentId,
      missionId: coopSnapshot.missionId,
      capacity: 4,
      playerCount: 2,
      status: 'in_progress' as const,
      sessionState: 'active' as const,
      createdAt: '2026-12-14T12:00:00Z',
      players: [
        {
          playerId: 'user:7',
          displayName: 'Vesper',
          isAuthenticated: true,
          isReady: true,
          isHost: true,
          joinedAt: '2026-12-14T12:00:00Z',
          level: 2,
        },
        {
          playerId: 'guest:ally',
          displayName: 'Kaelen',
          isAuthenticated: false,
          isReady: true,
          isHost: false,
          joinedAt: '2026-12-14T12:00:05Z',
          level: 1,
        },
      ],
    };

    act(() => {
      ws.simulateOpen();
      ws.simulateServerEvent({
        type: 'connected',
        payload: {
          player: activeRoom.players[0],
          presence: { onlinePlayers: 2, activeRooms: 1, players: [] },
          rooms: [activeRoom],
        },
      });
      ws.simulateServerEvent({
        type: 'session_started',
        payload: {
          room: activeRoom,
          sessionId: coopSnapshot.sessionId,
          startedAt: coopSnapshot.startedAt,
          coopState: coopSnapshot,
        },
      });
    });

    // Team HUD & teammate vitals rendered
    expect(screen.getByTestId('coop-hud-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('coop-wave-counter')).toHaveTextContent('Wave 1 / 2');
    expect(screen.getByTestId('coop-player-card-guest:ally')).toHaveTextContent('Kaelen');
    expect(screen.getByTestId('coop-player-card-guest:ally')).toHaveTextContent('HP 90 / 100');

    // Teammate real-time position & HP sync update
    act(() => {
      ws.simulateServerEvent({
        type: 'player_state_updated',
        payload: {
          roomId: coopSnapshot.roomId,
          player: {
            ...coopSnapshot.players[1],
            x: 520,
            y: 840,
            hp: 65,
            animState: 'moving',
          },
        },
      });
    });
    expect(screen.getByTestId('coop-player-card-guest:ally')).toHaveTextContent('HP 65 / 100');
    expect(screen.getByTestId('coop-player-card-guest:ally')).toHaveTextContent('POS (520, 840)');

    // Attack shared enemy -> emits coop_attack & receives coop_enemy_updated
    fireEvent.click(screen.getByTestId('coop-attack-enemy-1'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"coop_attack"'))).toBe(true);

    act(() => {
      ws.simulateServerEvent({
        type: 'coop_enemy_updated',
        payload: {
          roomId: coopSnapshot.roomId,
          enemy: { ...coopSnapshot.enemies[0], hp: 0, defeated: true },
          attackerPlayerId: 'user:7',
          damageApplied: 60,
          attackerStats: { playerId: 'user:7', damageDealt: 60, kills: 1 },
        },
      });
      ws.simulateServerEvent({
        type: 'coop_objective_updated',
        payload: {
          roomId: coopSnapshot.roomId,
          objectives: [
            { ...coopSnapshot.objectives[0], current: 1, completed: true },
            coopSnapshot.objectives[1],
          ],
          notification: 'Cyber Soldier #1 neutralized!',
        },
      });
    });

    expect(screen.getByTestId('coop-enemy-enemy-1')).toHaveTextContent('NEUTRALIZED');
    expect(screen.getByTestId('coop-objective-obj-elim')).toHaveTextContent('1/1');

    // Trigger cooperative objective action
    fireEvent.click(screen.getByTestId('coop-obj-action-obj-relay'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"coop_objective_action"'))).toBe(true);

    // Send Team Chat and verify HTML-escaped broadcast renders as literal text without script execution
    fireEvent.change(screen.getByTestId('coop-chat-input'), {
      target: { value: 'Flanking left corridor!' },
    });
    fireEvent.click(screen.getByTestId('coop-chat-send-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"team_chat"'))).toBe(true);

    act(() => {
      ws.simulateServerEvent({
        type: 'coop_chat_message',
        payload: {
          roomId: coopSnapshot.roomId,
          message: {
            messageId: 'msg-1',
            playerId: 'guest:ally',
            displayName: 'Kaelen',
            text: '&lt;script&gt;alert(1)&lt;/script&gt; Hold relay!',
            timestamp: '2026-12-14T12:01:00Z',
          },
        },
      });
    });
    expect(screen.getByTestId('coop-chat-messages')).toHaveTextContent('Hold relay!');
    expect(screen.getByTestId('coop-chat-messages').querySelector('script')).toBeNull();

    // Unexpected drop keeps Coop HUD alive in Reconnecting indicator
    act(() => {
      ws.simulateUnexpectedDrop(1006, 'Brief signal loss');
    });
    expect(screen.getByTestId('coop-reconnecting-badge')).toBeInTheDocument();

    // Reconnect and complete co-op mission -> claim server reward
    act(() => {
      ws.simulateOpen();
      ws.simulateServerEvent({
        type: 'connected',
        payload: {
          player: activeRoom.players[0],
          presence: { onlinePlayers: 2, activeRooms: 1, players: [] },
          rooms: [activeRoom],
        },
      });
      ws.simulateServerEvent({
        type: 'coop_mission_completed',
        payload: {
          sessionId: coopSnapshot.sessionId,
          roomId: coopSnapshot.roomId,
          missionId: coopSnapshot.missionId,
          bossDefeatedId: null,
          totalTeamEliminations: 1,
          individualRewards: [
            {
              playerId: 'user:7',
              displayName: 'Vesper',
              xpEarned: 185,
              creditsEarned: 90,
              damageDealt: 60,
              eliminations: 1,
              bossContributed: false,
              rewardClaimId: 'coop:coop-sess-01',
            },
          ],
          completedAt: '2026-12-14T12:03:00Z',
        },
      });
    });

    expect(screen.getByTestId('coop-victory-overlay')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('coop-claim-rewards-btn'));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/multiplayer/sessions/claim-reward', {
        session_id: 'coop-sess-01',
      });
      expect(screen.getByTestId('coop-reward-claimed-msg')).toHaveTextContent('+185 XP');
    });
    expect(store.getState().progression.totalXp).toBe(485);
  });

  it('displays the Team Defeat overlay cleanly on squad wipe', () => {
    const sockets: MockWebSocket[] = [];
    const manager = new MultiplayerConnectionManager((url) => {
      const ws = new MockWebSocket(url);
      sockets.push(ws);
      return ws;
    });
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/multiplayer']}>
          <Routes>
            <Route
              path="/multiplayer"
              element={<MultiplayerLobbyPage connectionManager={manager} />}
            />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const ws = sockets[0];
    const snap = buildSampleCoopSnapshot('room-wipe-1', 'sess-wipe-1');

    act(() => {
      ws.simulateOpen();
      ws.simulateServerEvent({
        type: 'session_started',
        payload: {
          sessionId: snap.sessionId,
          startedAt: snap.startedAt,
          coopState: snap,
          room: {
            roomId: snap.roomId,
            name: 'Doomed Run',
            hostPlayerId: 'user:7',
            environmentId: snap.environmentId,
            missionId: snap.missionId,
            capacity: 2,
            playerCount: 2,
            status: 'in_progress',
            sessionState: 'active',
            createdAt: snap.startedAt,
            players: [],
          },
        },
      });
      ws.simulateServerEvent({
        type: 'coop_mission_failed',
        payload: {
          sessionId: snap.sessionId,
          roomId: snap.roomId,
          reason: 'All squad operatives went KIA.',
        },
      });
    });

    expect(screen.getByTestId('coop-defeat-overlay')).toBeInTheDocument();
    expect(screen.getByTestId('coop-defeat-overlay')).toHaveTextContent(
      'All squad operatives went KIA.',
    );
  });
});
