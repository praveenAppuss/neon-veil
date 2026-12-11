# System Architecture — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

## 1. Architectural Principles

1. **Clear Separation of Concerns:**
   - **`packages/game`** owns real-time 60 FPS simulation, rendering, input handling, combat physics, AI, and scene transitions inside Phaser 3.
   - **`apps/web`** owns browser UI, menus, responsive HUD overlays, authentication, character/inventory panels, and credits/about views in React + Tailwind CSS.
   - **`apps/api`** owns authoritative account security, JWT session management, cloud save persistence, progression validation, and telemetry in FastAPI + PostgreSQL.
   - **`packages/shared`** defines canonical constants, state contracts, and DTO interfaces so frontend and game engine never drift.
2. **Decoupled Engine-to-UI Bridge:**
   - React never reaches directly into Phaser scene objects or physics bodies.
   - Phaser emits typed state snapshots and events (HP, energy/RAM, cooldowns, ammo, loot notifications, dialogue triggers, pause state) across `packages/game/src/bridge/` to React hooks in `apps/web/src/hooks/`.
   - React dispatches high-level commands (start mission, equip cyberware, resume, audio volume) back through the same typed bridge.
3. **Authoritative & Resilient Persistence:**
   - Local play remains snappy during combat; checkpoints, inventory transactions, and mission completions synchronize asynchronously with FastAPI endpoints backed by PostgreSQL.
   - All database schema evolution is strictly versioned through Alembic migrations.

---

## 2. High-Level System Diagram

```text
+-------------------------------------------------------------------+
|                        Browser Client                             |
|                                                                   |
|  +---------------------------+     +---------------------------+  |
|  |   apps/web (React + TW)   |     | packages/game (Phaser 3)  |  |
|  | - Title / Auth / Credits  |<--->| - Scenes & Tilemaps       |  |
|  | - Cyberpunk HUD Overlay   |Bridge - Player / Combat / AI    |  |
|  | - Inventory / Cyberware   |     | - Shaders / VFX / Audio   |  |
|  +-------------+-------------+     +-------------+-------------+  |
|                |                                 |                |
|                +----------------+----------------+                |
|                                 |                                 |
|                    packages/shared (Contracts)                    |
+---------------------------------+---------------------------------+
                                  | HTTPS / JSON (JWT Bearer)
+---------------------------------v---------------------------------+
|                   apps/api (Python + FastAPI)                     |
|  - Auth Service (JWT + Argon2/bcrypt password hashing)            |
|  - Save & Progression Service (Pydantic v2 validation)            |
|  - SQLAlchemy 2 ORM + Alembic Migrations                          |
+---------------------------------+---------------------------------+
                                  | SQL (psycopg)
+---------------------------------v---------------------------------+
|                      PostgreSQL Database                          |
|  - users, refresh_tokens, save_slots, player_builds, sector_logs  |
+-------------------------------------------------------------------+
```

---

## 3. Layer Breakdown

### 3.1 Frontend Shell (`apps/web`)
- **Tooling:** React 18+, Vite, TypeScript (strict mode), Tailwind CSS.
- **State Strategy:** Lightweight state store / React context for session, user profile, settings, and live HUD mirror fed by the game bridge.
- **Identity & Credits:** Dedicated About / Credits modal and title footer displaying **NEON VEIL: THE LAST SIGNAL — Developed by Praveen MP**.

### 3.2 Game Engine (`packages/game`)
- **Tooling:** Phaser 3 + TypeScript.
- **Core Modules:**
  - `scenes/`: `BootScene`, `PreloadScene`, `TitleBackdropScene`, `SectorScene`, `BossArenaScene`.
  - `entities/`: Modular entity hierarchy using composition for health, hitbox, hurtbox, status effects, and cybernetic modifiers.
  - `systems/`: `CombatSystem`, `AbilitySystem`, `AISystem`, `SpawnSystem`, `LootSystem`, `VFXSystem`, `AudioSystem`.
  - `bridge/`: Strongly typed `EventEmitter` contract preventing memory leaks on React unmount.

### 3.3 Backend Service (`apps/api`)
- **Tooling:** Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, Uvicorn.
- **Security:**
  - Passwords hashed with strong adaptive hashing (Argon2id or bcrypt).
  - Short-lived JWT access tokens + rotatable refresh tokens.
  - Strict CORS configuration and environment-driven secrets via `pydantic-settings`.
- **Database Schema (Planned):**
  - `users`: account identity, hashed password, timestamps, role/status.
  - `save_slots`: character state JSONB/normalized tables, active sector, credits, XP, level.
  - `inventory_items` / `equipped_cyberware`: validated gear & upgrades.
  - `mission_progress`: unlocked sectors, defeated bosses, signal fragments collected.

### 3.4 Testing Strategy
- **Backend (`apps/api/tests/`):** Pytest + HTTPX test client against isolated test database transactions.
- **Game Engine (`packages/game/tests/`):** Unit tests for combat math, damage mitigation, status timers, AI transitions, and bridge payloads.
- **Frontend (`apps/web/`):** Component & hook tests (Vitest + Testing Library).
- **Cross-Layer (`tests/integration/`, `tests/e2e/`):** Full-stack API contract checks and Playwright browser flows.
