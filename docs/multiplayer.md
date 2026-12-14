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

## 5. Stage 15 Cooperative Gameplay Architecture

Stage 15 upgrades the Stage 12 WebSocket lobby into a real-time server-authoritative cooperative gameplay experience across all layers:

1. **Real-Time Player & Enemy Synchronization:**
   - **Shared Contracts (`packages/shared`):** Added `CoopSessionSnapshot`, `CoopPlayerCombatState`, `CoopEnemyState`, `CoopObjectiveState`, `CoopChatMessage`, `CoopMissionCompletedPayload`, `CoopClaimRewardResponse`, and `CoopMatchHistoryEntry` plus `GAME_COOP_LOCAL_PLAYER_MOVE`, `GAME_COOP_ATTACK_ENEMY`, `UI_COOP_REMOTE_PLAYERS`, and `UI_COOP_ENEMY_STATE` bridge contracts.
   - **Phaser 3 Remote Rendering (`packages/game`):** Added `RemotePlayerAvatar` (smooth position/rotation interpolation, procedural teammate chassis, stride animation, connection indicator, nameplate, health bar) and `CoopSyncController` (throttled `60ms` local movement emit in `ForgottenDistrictScene`).
2. **Authoritative Backend Co-op Session (`apps/api`):**
   - `CoopMatchSession` (`apps/api/app/services/coop_session.py`) validates sender identity (`player_sync` clamped to map bounds `0..2800` × `0..1800` and sender's own `playerId`), enforces per-weapon damage caps & `60ms` attack cadence (`ATTACK_RATE_LIMITED`) on `coop_attack`, deduplicates objective actions (`coop_objective_action`), HTML-escapes & rate-limits `team_chat` (`<=240` chars, `50`-message session history), detects squad wipes (`coop_mission_failed`), and issues per-player rewards (`individualRewards`).
   - Verified server receipts (`POST /api/v1/multiplayer/sessions/claim-reward`) award XP, credits, eliminations, boss clears, `multiplayer_victories += 1`, and unlock the `team_player` achievement with strict `coop:{session_id}` idempotency, surfaced in `GET /api/v1/multiplayer/history`.
3. **Frontend Cooperative HUD & Team Comms (`apps/web`):**
   - `CoopHudOverlay.tsx` + `MultiplayerLobbyPage.tsx` + `multiplayerSlice.ts` provide live Teammate Cards, Wave Counter, Shared Objectives with interactive zone/relay/cache actions, Synchronized Enemy/Boss target engagement, optional synchronized Phaser tactical viewport toggle, HTML-safe Team Chat, Reconnection badge, and Team Victory / Defeat overlays.

### Stage 15 WebSocket Events
| Direction | Event Type | Purpose |
| :--- | :--- | :--- |
| Client → Server | `player_sync` | Throttled local position, velocity, facing angle, animState, and HP update. |
| Client → Server | `coop_attack` | Weapon strike against shared enemy/boss ID (`server`-validated damage & cadence). |
| Client → Server | `coop_objective_action` | Cooperative `collect_item`, `activate_point`, or `reach_zone` interaction. |
| Client → Server | `team_chat` | Squad text message (`<=240` chars, spam-throttled, HTML-escaped). |
| Server → Client | `coop_state_sync` | Full authoritative `CoopSessionSnapshot` sync. |
| Server → Client | `player_state_updated` | Peer teammate movement/vital update broadcast. |
| Server → Client | `coop_enemy_updated` | Updated shared enemy HP/defeat & attacker `damageDealt`/`kills`. |
| Server → Client | `coop_objective_updated` | Shared objective progress & combat event notification. |
| Server → Client | `coop_chat_message` | Escaped team chat broadcast with server timestamp. |
| Server → Client | `coop_mission_completed` | Victory state & individual reward receipts. |
| Server → Client | `coop_mission_failed` | Squad wipe state & failure reason. |

### Remaining Boundaries
- **Single-Node In-Memory Session Store:** `MultiplayerHub` and `CoopMatchSession` execute cleanly in FastAPI process memory for single-node/free-tier hosting; multi-worker Redis Pub/Sub synchronization and full automated boss-projectile simulation on the server are reserved for future scaling stages.
- **Guest Co-op Play vs Verified Rewards:** Guest operatives can join co-op sessions, fight shared enemies, and chat in real time, while persistent XP/credit/achievement reward claims require an authenticated Operative JWT account.
