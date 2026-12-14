# Anti-Cheat, Security Hardening & Competitive Ranking — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

## 1. Overview (Stage 16)

Stage 16 hardens **NEON VEIL: THE LAST SIGNAL** with server-authoritative gameplay checks, persistent anti-cheat telemetry & gradual cooldown enforcement, seasonal competitive MMR ranking inside the existing leaderboard, and a strictly administrator-gated moderation dashboard.

---

## 2. Server-Authoritative Gameplay Validation

1. **Cooperative Match Authority (`apps/api/app/services/coop_session.py`):**
   - **Movement & Teleport Detection:** `update_player_state` tracks each operative's `last_sync_ts` and last verified coordinates. Out-of-bounds jumps (`INVALID_TELEPORTATION`), movement deltas exceeding `550 px/s * dt + 220 px` (`IMPOSSIBLE_MOVEMENT_SPEED`), dead-player warping (`PLAYER_DOWNED`), and dead-player self-healing (`INVALID_HEALTH_STATE`) are rejected and logged as session security flags.
   - **Weapon & Damage Authority:** `apply_attack` enforces known weapon validation (`INVALID_WEAPON_USAGE`), positive finite values (`INVALID_DAMAGE_VALUE`), per-weapon `WEAPON_MAX_DAMAGE` caps, `60ms` cooldowns, and escalating anomaly flags (`ABNORMAL_DAMAGE_VALUE`, rejecting repeated strikes at `ABNORMAL_DAMAGE_REJECTED`).
2. **Solo Mission Progression Authority (`apps/api/app/services/progression_service.py`):**
   - Enforces per-mission XP ceilings (`5000` standard / `6500` boss raid) and elimination ceilings (`250`), verifies `boss_defeated_id` against `MISSION_EXPECTED_BOSS` (`BOSS_MISSION_MISMATCH`), checks account cooldown restrictions (`ensure_user_not_restricted`), and audits duplicate `reward_claim_id` submissions (`DUPLICATE_REWARD_REQUEST`) while staying safely idempotent.

---

## 3. Anti-Cheat & Security Audit Service

Module: `apps/api/app/services/anti_cheat_service.py` (backed by Alembic migration `20261214_0007_add_security_anticheat_and_ranked_season.py`):
- **Models:** `SecurityEvent`, `ModerationActionLog`, `MatchAuditRecord`, plus `User.role`, `User.restricted_until`, `User.restriction_reason`.
- **Configurable Suspicion Scoring:**
  - `INVALID_TELEPORTATION`: `40` pts (`high`)
  - `IMPOSSIBLE_MOVEMENT_SPEED`: `35` pts (`high`)
  - `INVALID_HEALTH_STATE`: `40` pts (`high`)
  - `INVALID_WEAPON_USAGE`: `30` pts (`high`)
  - `ABNORMAL_DAMAGE_VALUE`: `35` pts (`high`)
  - `FORGED_MISSION_COMPLETION`: `45` pts (`high`)
  - `MANIPULATED_LEADERBOARD_OR_RATING`: `50` pts (`critical`)
  - `SUSPICIOUS_WEBSOCKET_FLOOD`: `25` pts (`medium`)
  - `DUPLICATE_REWARD_REQUEST`: `15` pts (`low`)
- **Graduated Enforcement:** Single suspicious events log telemetry cleanly without permanent bans. When sliding 60-minute suspicion points reach `AUTO_RESTRICTION_THRESHOLD = 100`, non-admin accounts receive a **15-minute temporary cooldown** (`restricted_until`), blocking progression reward claims and WebSocket uplinks (`403 ACCOUNT_RESTRICTED` / WS `4403`).

---

## 4. Competitive Ranking & Seasons

1. **Deterministic Formula (`apps/api/app/services/ranking_service.py`):**
   - Active Season initialized automatically (`Season 1: Signal Zero`, `S1-SIGNAL-ZERO`, base `1000`, floor `400`).
   - Elo expectation vs mission difficulty target (`1000 + offset`): `E = 1 / (1 + 10^((R_target - R) / 400))`, `K = 32`.
   - Victory adds `max(8, round(K * (1 - E)) + min(12, damage // 120 + kills * 2 + boss_bonus))`.
   - Defeat subtracts `max(5, round(0.75 * K * E))`, floored at `400`.
   - Settled strictly server-side per verified `RankedMatchResult` (deduplicated per `(session_id, user_id)`). Clients cannot submit custom scores or ratings.
2. **Ranking Tiers (`packages/shared/src/constants/ranking.ts`):**
   - `bronze` (`400+`), `silver` (`950+`), `gold` (`1150+`), `platinum` (`1350+`), `cyber_diamond` (`1600+`), `apex_signal` (`1900+`).
3. **Leaderboard Integration:** Extends `GET /api/v1/leaderboard?category=competitive_rating&tier=...` and `GET /api/v1/leaderboard/competitive/me` inside existing `LeaderboardPage` (`/leaderboard`).

---

## 5. Restricted Moderation Dashboard & Security Hardening

- **Admin Endpoints (`apps/api/app/api/v1/endpoints/admin.py`):** Protected by `require_admin_user` querying database `User.role == "admin"` (`401` unauthenticated, `403 ADMIN_REQUIRED` for normal players; public registration always creates `"player"`).
  - `GET /api/v1/admin/security/overview`
  - `GET /api/v1/admin/security/players/{user_id}`
  - `POST /api/v1/admin/moderation/restrict`
  - `POST /api/v1/admin/moderation/lift`
- **HTTP Headers (`apps/api/app/main.py`):** Adds `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Cache-Control: no-store` on `/api/v1/auth` and `/api/v1/admin`.
- **WebSocket Hardening (`apps/api/app/api/v1/endpoints/multiplayer.py`):** Blocks disabled/restricted DB accounts (`4403`) and disconnects repeated malformed/invalid WS floods (`4408 SUSPICIOUS_WEBSOCKET_FLOOD`).

---

## 6. Known Limitations

- **PvE Co-op Competitive Ratings Only:** Ranked matches currently settle from server-verified cooperative operations rather than head-to-head PvP arenas (future stage).
- **Single-Node In-Memory WebSocket Flood Counters:** Per-connection WS invalid-frame counters operate in FastAPI process memory per node; cross-node scaling requires Redis pub/sub synchronization.
- **Role Promotion:** Initial administrator accounts must be promoted directly in the database (`users.role = 'admin'`) or via backend seed scripts; public sign-up strictly enforces `'player'`.
