# Multiplayer Foundation Architecture — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

## 1. Overview (Stage 12)

Stage 12 establishes the real WebSocket-based multiplayer foundation across `@neon-veil/shared`, `apps/api` (FastAPI), and `apps/web` (React + Redux Toolkit) without disturbing the existing single-player campaign, progression, arsenal, world exploration, audio engine, or boss battles.

---

## 2. System Modules

1. **Shared Contracts (`packages/shared`):**
   - `packages/shared/src/constants/multiplayer.ts`: Capacity constraints (`2–4` players), heartbeat cadence (`15000ms`), exponential reconnect backoff (`1s → 2s → 4s → 8s → 16s`), room/connection/presence/session enums, and runtime validators (`isValidRoomCapacity`, `sanitizeRoomName`, `computeReconnectBackoffMs`).
   - `packages/shared/src/types/multiplayer.ts`: Typed DTOs (`MultiplayerPlayerIdentity`, `MultiplayerRoomInfo`, `MultiplayerPresenceSnapshot`, `MultiplayerClientEvent`, `MultiplayerServerEvent`, `MultiplayerStatusResponse`, `MultiplayerRoomsListResponse`) and envelope guards (`isValidMultiplayerClientEvent`, `isValidMultiplayerServerEvent`).

2. **FastAPI Multiplayer Hub (`apps/api`):**
   - `apps/api/app/services/multiplayer_service.py`: In-memory `MultiplayerHub` handling connection registry, online/lobby/match presence, room creation/join/leave, duplicate membership prevention, capacity enforcement (`2–4`), host migration when the host leaves, automatic empty room disposal, Quick Match matchmaking, and safe room-scoped event broadcasting.
   - `apps/api/app/api/v1/endpoints/multiplayer.py`:
     - `GET /api/v1/multiplayer/status` — live WebSocket hub availability, player count, and active room count.
     - `GET /api/v1/multiplayer/rooms` — open/active rooms and live player presence snapshot.
     - `WS /api/v1/multiplayer/ws` — real-time WebSocket endpoint supporting optional JWT authentication (`?token=<jwt>` or `Authorization: Bearer <jwt>`, closing with `4401` on invalid tokens) and scoped guest operatives (`?callsign=<name>`). Never exposes passwords, token material, or hashes.

3. **Frontend Connection Manager & Lobby (`apps/web`):**
   - `apps/web/src/services/multiplayerConnectionManager.ts`: Reusable `MultiplayerConnectionManager` handling WebSocket lifecycle, duplicate-socket prevention, ping/pong heartbeat telemetry, exponential reconnect backoff, and deterministic cleanup on disconnect/unmount.
   - `apps/web/src/features/multiplayer/multiplayerSlice.ts`: Redux Toolkit slice synchronized with `MultiplayerConnectionManager` status snapshots and typed server events.
   - `apps/web/src/pages/MultiplayerLobbyPage.tsx` (`/multiplayer`): Accessible from `MULTIPLAYER` on the Main Menu; displays uplink status/latency, live operative presence, Create Room, Quick Match, Available Rooms list, Waiting Lobby player slots (`2–4`), Ready toggle, Host Session Launch, Leave Room, and connection Error/Retry controls.

---

## 3. WebSocket Event Contracts

### Client → Server (`MultiplayerClientEvent`)
| Event Type | Payload | Description |
| :--- | :--- | :--- |
| `ping` | `{ timestamp: number }` | Client heartbeat probe for RTT calculation. |
| `list_rooms` | — | Requests refreshed `rooms_list` snapshot. |
| `create_room` | `{ name, environmentId, missionId, capacity }` | Creates a `2–4` slot waiting room if not already seated. |
| `join_room` | `{ roomId }` | Joins an open waiting room under capacity. |
| `leave_room` | `{ roomId }` | Leaves current room, migrates host if needed, or closes empty room. |
| `quick_match` | `{ preferredEnvironmentId?, preferredMissionId?, preferredCapacity? }` | Joins the best open waiting room or creates a matching squad room. |
| `set_ready` | `{ roomId, isReady }` | Updates operative readiness inside waiting room. |
| `start_session` | `{ roomId }` | Host-only session start once all seated players are ready. |

### Server → Client (`MultiplayerServerEvent`)
| Event Type | Description |
| :--- | :--- |
| `connected` | Initial snapshot (`player`, `presence`, `rooms`). |
| `pong` | Heartbeat reply with `serverTimestamp` and `clientTimestamp`. |
| `presence_updated` | Updated `onlinePlayers`, `activeRooms`, and operative states. |
| `rooms_list` | Current non-closed squad rooms list. |
| `room_joined` | Sent to joining/creating player with complete `MultiplayerRoomInfo`. |
| `room_updated` | Broadcast to room members on join, leave, host migration, or ready toggle. |
| `room_left` | Confirmation sent to leaving player. |
| `player_joined` / `player_left` | Incremental room membership events broadcast to peers. |
| `session_started` | Broadcast to all room members when host starts a synchronized session. |
| `error` | Structured error (`INVALID_CAPACITY`, `ROOM_FULL`, `ALREADY_IN_ROOM`, `DUPLICATE_MEMBERSHIP`, `ROOM_NOT_JOINABLE`, `PLAYERS_NOT_READY`, `HOST_ONLY`, etc.). |

---

## 4. Running Backend & Frontend Locally

### Start Multiplayer Backend (`apps/api`)
```powershell
cd c:\Projects\Neon_Veil\neon-veil\apps\api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- REST status endpoint: `http://127.0.0.1:8000/api/v1/multiplayer/status`
- WebSocket endpoint: `ws://127.0.0.1:8000/api/v1/multiplayer/ws`

### Launch Frontend (`apps/web`)
```powershell
cd c:\Projects\Neon_Veil\neon-veil
npm run dev:web
```
Navigate to `http://localhost:5173/multiplayer` (or click **MULTIPLAYER** from Main Menu).

---

## 5. Current Limitations (Stage 12 Scope)

- **Lobby & Matchmaking Foundation Only:** Launching a session (`session_started`) synchronizes room state and transitions players to `in_match`, but real-time multiplayer combat entity/projectile state replication inside Phaser 3 is intentionally reserved for future stages.
- **Single-Node In-Memory Hub:** `MultiplayerHub` tracks rooms and presence in process memory cleanly for single-instance/free-tier deployments; multi-worker horizontal scaling (e.g., Redis Pub/Sub) is not yet enabled.
- **Achievements, Leaderboards & Competitive MMR:** Quick Match uses availability + sector/mission affinity + fill ratio; skill/MMR matchmaking and leaderboards are planned for future stages.
