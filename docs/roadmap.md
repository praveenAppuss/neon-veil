# Progressive Development Roadmap & Commit Strategy

> **Project:** NEON VEIL: THE LAST SIGNAL  
> **Developer:** Developed by Praveen MP

## 1. Engineering Philosophy

This project is built **stage by stage**. Every stage has explicit deliverables, automated verification, documentation updates, and a clean Git branch/merge trail into `develop` (and `main` at major milestones).

---

## 2. Commit Target & Discipline (80–100+ Meaningful Commits)

- **Minimum Threshold:** At least 50 meaningful commits across the full project lifecycle.
- **Target Range:** **80–100+ real, coherent commits** emerging naturally from granular, well-scoped engineering tasks.
- **Rules:**
  - Use **Conventional Commits** (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `style:`, `perf:`).
  - **Never** create empty commits or artificially split a single 5-line edit just to inflate commit count.
  - Every commit must leave the codebase coherent and passing its stage checks.

---

## 3. Staged Development Plan

### Stage 1 — Monorepo & Documentation Foundation *(Current Stage)*
- **Scope:** Workspace verification, Git & GitHub setup (`main`, `develop`), monorepo directories, `.gitignore`, `.env.example`, `.editorconfig`, `README.md`, `CHANGELOG.md`, GDD, Architecture, Roadmap, Git Workflow docs.
- **Verification:** Directory integrity check, clean `git status`, remote connectivity & safe push.
- **Estimated Commits:** 1–2 foundational commits.

### Stage 2 — Toolchain & Workspace Scaffolding
- **Scope:** Root workspace configuration (`package.json`/workspaces, TypeScript base config, linting/formatting), Vite + React + Tailwind skeleton (`apps/web`), Phaser 3 skeleton (`packages/game`), shared contracts package (`packages/shared`), FastAPI + SQLAlchemy + Alembic + Pytest skeleton (`apps/api`).
- **Verification:** TypeScript build, Vite dev/build check, FastAPI `/health` endpoint test via Pytest.
- **Estimated Commits:** 8–10 commits.

### Stage 3 — Database Schema, Auth & Cloud Save API
- **Scope:** PostgreSQL configuration, SQLAlchemy 2 models (`User`, `SaveSlot`, `CharacterProgress`), initial Alembic migration, password hashing, JWT access/refresh auth endpoints, save/load endpoints, Pydantic schemas, comprehensive Pytest suite.
- **Verification:** Alembic upgrade/downgrade test, Pytest auth & persistence integration suite.
- **Estimated Commits:** 10–14 commits.

### Stage 4 — Web Shell, Theme, Auth UI & Credits Identity
- **Scope:** Cyberpunk Tailwind theme, Title screen, Login/Register flow, Save Slot selector, Settings modal, Credits/About page featuring **Developed by Praveen MP**, typed API client, React tests.
- **Verification:** Frontend unit/component tests, production build, authenticated API round-trip test.
- **Estimated Commits:** 8–12 commits.

### Stage 5 — Phaser 3 Engine Core, Bridge & Player Controller
- **Scope:** Boot/Preload scenes, typed Phaser-React bridge, 8-directional player movement, camera tracking, phase dash with i-frames and cooldowns, basic tilemap arena, input manager, engine unit tests.
- **Verification:** Game engine unit tests + live browser canvas render check.
- **Estimated Commits:** 8–12 commits.

### Stage 6 — Combat System, Weapons & Cybernetic Abilities
- **Scope:** Melee combo system, ranged pulse projectiles with object pooling, hitboxes/hurtboxes, hit-stop, knockback, damage numbers, Neural RAM system, 3 active cybernetic skills (*Overclock*, *EMP Surge*, *Holo-Decoy*), HUD integration.
- **Verification:** Deterministic combat math tests, ability cooldown/RAM tests, E2E combat smoke check.
- **Estimated Commits:** 10–14 commits.

### Stage 7 — Enemy AI, Loot Drops & RPG Progression
- **Scope:** Patrol/chase/telegraph/attack AI state machines, 3–4 enemy archetypes, loot drops (Credits, Signal Shards, Nano-Injectors, Cyberware), inventory & cyberware equip UI, stat recalculation, cloud save auto-sync.
- **Verification:** AI state tests, stat calculation tests, API persistence verification.
- **Estimated Commits:** 10–14 commits.

### Stage 8 — Multi-Sector Campaign, Terminals & Boss Encounters
- **Scope:** Sector 01–04 level layouts, interactive hacking terminals, Signal Fragment lore logs, multi-phase Boss Warden encounters, victory/defeat flows, endgame credits sequence.
- **Verification:** Boss phase transition tests, sector progression integration tests.
- **Estimated Commits:** 12–16 commits.

### Stage 9 — VFX, Shaders, Procedural/Synth Audio & Polish
- **Scope:** Rain/neon particle systems, hit flash & screen-shake tuning, Web Audio / SFX & music controller with mute/volume persistence, responsive HUD polish, accessibility tweaks.
- **Verification:** Performance profiling, audio toggle persistence tests, visual QA.
- **Estimated Commits:** 6–10 commits.

### Stage 10 — End-to-End QA, Security Hardening & Release Readiness
- **Scope:** Full Playwright E2E suite, security/CORS/JWT audit, Docker/local production build validation, final documentation & `CHANGELOG.md` release tagging on `main`.
- **Verification:** Full Pytest + frontend + game + E2E test suites passing green.
- **Estimated Commits:** 6–10 commits.

---

**Total Projected Commits:** ~80–110+ meaningful, verified commits.
