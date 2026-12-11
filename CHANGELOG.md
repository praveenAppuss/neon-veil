# Changelog

All notable stages and verified milestones of **NEON VEIL: THE LAST SIGNAL** (*Developed by Praveen MP*) are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

### Stage 4 — First Playable District and Player Movement
- Added `ForgottenDistrictScene`, `FORGOTTEN_DISTRICT_MAP` (`2400x1600` main road, sidewalks, alleys, Substation Courtyard exploration zone with dormant Relay Beacon, damaged buildings, abandoned vehicles, barricades, and neon signs), and `AtmosphereSystem` lighting/rain effects.
- Implemented modular top-down `PlayerCharacter` with procedural cyber-runner rig, walking stride & idle breathing animations, and Arcade Physics collision body.
- Implemented `InputController` (WASD + Arrow keys + normalized diagonal speed + Escape pause edge trigger) and `CameraController` (smooth follow, deadzone, world bounds, responsive zoom).
- Added `/play` route (`PlayPage`), `GameHudOverlay` (district name, prototype integrity bar, keyboard hints, pause button), and single guarded `PauseMenuOverlay` (Resume / Main Menu) wired through `GameBridge` and `gameShellSlice`.
- Connected `IntroPage` **Continue** flow directly into The Forgotten District and added Vitest unit/integration coverage (`forgottenDistrict.test.ts`, `PlayPage.test.tsx`).

### Stage 3 — Premium Cyberpunk Landing Page and Main Menu
- Added shared `GameSettings`, `GraphicsQuality`, and `UI_APPLY_SETTINGS` bridge contracts in `@neon-veil/shared`.
- Built original CSS + SVG `CyberpunkBackdrop` with dystopian city skyline, atmospheric neon fog, warning beacons, rain streaks, and `prefers-reduced-motion` accessibility support.
- Created cinematic `LandingPage` (`/`) with story hook, `PLAY NOW` CTA, responsive mobile/desktop cards, and **Developed by Praveen MP** attribution.
- Implemented `MainMenuPage` (`/menu`) with `NEW GAME`, disabled `CONTINUE` (save system pending), `SETTINGS`, and `CREDITS` (`CreditsPage` / `CreditsPanel`).
- Implemented `SettingsPage` / `SettingsPanel` and Redux `settingsSlice` with `localStorage` persistence for Master/Music/SFX volumes, Graphics Quality, and Fullscreen toggle, plus `IntroPage` (`/intro`) story briefing flowing into the preserved Phaser 3 `/engine` viewport.
- Added comprehensive Vitest suites (`settingsSlice.test.ts`, `Stage3Flow.test.tsx`).

### Stage 2 — Core Application Architecture and Setup
- Configured npm workspaces (`apps/web`, `packages/game`, `packages/shared`) and shared `tsconfig.base.json`.
- Implemented `@neon-veil/shared` constants, API types, game display/scene contracts, and React-Phaser bridge event contracts.
- Implemented `@neon-veil/game` Phaser 3 engine shell (`createNeonVeilGame`, `GameBridge`, `BootScene`, `PreloaderScene`, `MainMenuScene`, resize/scaling support, `assets/` layout) with Vitest coverage.
- Implemented `@neon-veil/web` React + Vite + TypeScript + Tailwind CSS shell, cyberpunk design tokens, React Router, Redux Toolkit store, Axios API client, ErrorBoundary, loading/error states, `PhaserCanvas` integration, and non-intrusive developer credit (**Developed by Praveen MP**).
- Implemented `apps/api` FastAPI service with SQLAlchemy 2, PostgreSQL (`psycopg`), Alembic setup, Pydantic settings, JWT + Argon2 (`pwdlib`) security scaffold, CORS, logging, centralized exception handlers, `GET /api/v1/health`, and Pytest suite.

### Stage 1 — Monorepo & Documentation Foundation
- Initialized Git repository on `main` and created `develop` integration branch connected to `origin`.
- Established monorepo directory architecture (`apps/web`, `apps/api`, `packages/game`, `packages/shared`, `tests/`, `docs/`).
- Added `.gitignore`, `.env.example`, `.editorconfig`, and module-level READMEs.
- Authored foundational documentation: `README.md`, `docs/architecture.md`, `docs/game-design.md`, `docs/roadmap.md`, and `docs/git-workflow.md`.
