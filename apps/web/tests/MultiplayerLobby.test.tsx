import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../src/app/store';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { MultiplayerLobbyPage } from '../src/pages/MultiplayerLobbyPage';
import {
  MultiplayerConnectionManager,
  type WebSocketLike,
} from '../src/services/multiplayerConnectionManager';

class MockWebSocket implements WebSocketLike {
  public readyState = 0; // CONNECTING
  public onopen: ((event: unknown) => void) | null = null;
  public onmessage: ((event: { data: string }) => void) | null = null;
  public onerror: ((event: unknown) => void) | null = null;
  public onclose: ((event: { code?: number; reason?: string }) => void) | null = null;
  public readonly sentMessages: string[] = [];
  public readonly url: string;
  public closeCalls = 0;

  constructor(url: string) {
    this.url = url;
  }

  public send(data: string): void {
    this.sentMessages.push(data);
  }

  public close(code?: number, reason?: string): void {
    this.closeCalls += 1;
    this.readyState = 3; // CLOSED
    this.onclose?.({ code, reason });
  }

  public simulateOpen(): void {
    this.readyState = 1; // OPEN
    this.onopen?.({});
  }

  public simulateServerEvent(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  public simulateUnexpectedDrop(code = 1006, reason = 'Socket lost'): void {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }
}

describe('Stage 12 Multiplayer Connection Manager, Lobby & Matchmaking', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('prevents duplicate sockets, sends heartbeats, and backs off exponentially on reconnect', () => {
    vi.useFakeTimers();
    const sockets: MockWebSocket[] = [];
    const manager = new MultiplayerConnectionManager((url) => {
      const ws = new MockWebSocket(url);
      sockets.push(ws);
      return ws;
    });

    manager.connect({ callsign: 'Kaelen' });
    manager.connect({ callsign: 'Kaelen' }); // duplicate attempt must be ignored
    expect(sockets).toHaveLength(1);
    expect(sockets[0].url).toContain('callsign=Kaelen');
    expect(manager.getStatus().status).toBe('connecting');

    sockets[0].simulateOpen();
    expect(manager.getStatus().status).toBe('connected');

    // Heartbeat ping fires after 15s
    vi.advanceTimersByTime(15000);
    expect(sockets[0].sentMessages.some((m) => m.includes('"type":"ping"'))).toBe(true);

    // Unexpected drop schedules reconnect #1 after 1000ms backoff
    sockets[0].simulateUnexpectedDrop(1006, 'Relay timeout');
    expect(manager.getStatus().status).toBe('reconnecting');
    expect(manager.getStatus().reconnectAttempt).toBe(1);

    vi.advanceTimersByTime(999);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);

    // Second drop schedules reconnect #2 after 2000ms
    sockets[1].simulateUnexpectedDrop(1006, 'Relay timeout');
    expect(manager.getStatus().reconnectAttempt).toBe(2);
    vi.advanceTimersByTime(1999);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);

    // Clean disconnect cancels timers and marks disconnected
    manager.disconnect();
    expect(manager.getStatus().status).toBe('disconnected');
    expect(sockets[2].closeCalls).toBe(1);
  });

  it('navigates from Main Menu to Multiplayer Lobby and drives room creation, ready state, session launch, and errors', async () => {
    const sockets: MockWebSocket[] = [];
    const manager = new MultiplayerConnectionManager((url) => {
      const ws = new MockWebSocket(url);
      sockets.push(ws);
      return ws;
    });
    const store = createAppStore();

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/menu']}>
          <Routes>
            <Route path="/menu" element={<MainMenuPage />} />
            <Route
              path="/multiplayer"
              element={<MultiplayerLobbyPage connectionManager={manager} />}
            />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /MULTIPLAYER/i }));
    await waitFor(() => {
      expect(screen.getByText(/MULTIPLAYER LOBBY/i)).toBeInTheDocument();
    });

    expect(sockets).toHaveLength(1);
    const ws = sockets[0];

    act(() => {
      ws.simulateOpen();
      ws.simulateServerEvent({
        type: 'connected',
        payload: {
          player: {
            playerId: 'guest:ALPHA1',
            displayName: 'Operative-01',
            isAuthenticated: false,
            isReady: false,
            isHost: false,
            joinedAt: '2026-12-14T00:00:00Z',
            level: 3,
          },
          presence: {
            onlinePlayers: 2,
            activeRooms: 1,
            players: [
              {
                playerId: 'guest:ALPHA1',
                displayName: 'Operative-01',
                status: 'online',
                roomId: null,
              },
              {
                playerId: 'guest:BETA02',
                displayName: 'Nyx',
                status: 'in_lobby',
                roomId: 'room-open-1',
              },
            ],
          },
          rooms: [
            {
              roomId: 'room-open-1',
              name: 'Nyx Recon Squad',
              environmentId: 'neon_city',
              missionId: 'mission-01-signal-breach',
              hostPlayerId: 'guest:BETA02',
              capacity: 4,
              playerCount: 1,
              status: 'waiting',
              sessionState: 'lobby',
              createdAt: '2026-12-14T00:00:00Z',
              players: [
                {
                  playerId: 'guest:BETA02',
                  displayName: 'Nyx',
                  isAuthenticated: false,
                  isReady: true,
                  isHost: true,
                  joinedAt: '2026-12-14T00:00:00Z',
                  level: 4,
                },
              ],
            },
          ],
        },
      });
    });

    expect(screen.getByTestId('mp-connection-status')).toHaveTextContent('UPLINK ONLINE');
    expect(screen.getByTestId('mp-online-count')).toHaveTextContent('2');
    expect(screen.getByTestId('mp-room-card-room-open-1')).toHaveTextContent('Nyx Recon Squad');

    // Quick match sends quick_match WebSocket event
    fireEvent.click(screen.getByTestId('mp-quick-match-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"quick_match"'))).toBe(true);

    // Create room submits create_room event and opens Waiting Lobby
    fireEvent.click(screen.getByTestId('mp-create-room-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"create_room"'))).toBe(true);

    const hostedRoom = {
      roomId: 'room-host-77',
      name: 'Aethelgard Vanguard',
      environmentId: 'neon_city' as const,
      missionId: 'mission-01-signal-breach',
      hostPlayerId: 'guest:ALPHA1',
      capacity: 4,
      playerCount: 1,
      status: 'waiting' as const,
      sessionState: 'lobby' as const,
      createdAt: '2026-12-14T00:01:00Z',
      players: [
        {
          playerId: 'guest:ALPHA1',
          displayName: 'Operative-01',
          isAuthenticated: false,
          isReady: false,
          isHost: true,
          joinedAt: '2026-12-14T00:01:00Z',
          level: 3,
        },
      ],
    };

    act(() => {
      ws.simulateServerEvent({ type: 'room_joined', payload: { room: hostedRoom } });
    });

    expect(screen.getByTestId('mp-waiting-lobby')).toBeInTheDocument();
    expect(screen.getByTestId('mp-start-session-btn')).toBeDisabled();

    // Toggle Ready sends set_ready -> host marks ready -> Launch Session enabled
    fireEvent.click(screen.getByTestId('mp-ready-toggle-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"set_ready"'))).toBe(true);

    act(() => {
      ws.simulateServerEvent({
        type: 'room_updated',
        payload: {
          room: {
            ...hostedRoom,
            players: [{ ...hostedRoom.players[0], isReady: true }],
          },
        },
      });
    });
    expect(screen.getByTestId('mp-start-session-btn')).not.toBeDisabled();

    fireEvent.click(screen.getByTestId('mp-start-session-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"start_session"'))).toBe(true);

    act(() => {
      ws.simulateServerEvent({
        type: 'session_started',
        payload: {
          sessionId: 'session-sync-99',
          startedAt: '2026-12-14T00:02:00Z',
          room: {
            ...hostedRoom,
            status: 'in_progress',
            sessionState: 'active',
            players: [{ ...hostedRoom.players[0], isReady: true }],
          },
        },
      });
    });
    expect(screen.getByTestId('mp-session-started-banner')).toHaveTextContent('session-sync-99');

    // Verify server error banner & Leave Room cleanup
    act(() => {
      ws.simulateServerEvent({
        type: 'error',
        payload: { code: 'ROOM_FULL', message: 'Squad capacity reached.' },
      });
    });
    expect(screen.getByTestId('mp-error-banner')).toHaveTextContent('ROOM_FULL');

    fireEvent.click(screen.getByTestId('mp-leave-room-btn'));
    expect(ws.sentMessages.some((m) => m.includes('"type":"leave_room"'))).toBe(true);
    act(() => {
      ws.simulateServerEvent({ type: 'room_left', payload: { roomId: 'room-host-77' } });
    });
    expect(screen.queryByTestId('mp-waiting-lobby')).not.toBeInTheDocument();
  });
});
