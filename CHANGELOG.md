# Changelog

All notable stages and verified milestones of **NEON VEIL: THE LAST SIGNAL** (*Developed by Praveen MP*) are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and uses [Conventional Commits](https://www.conventionalcommits.org/).

## [Unreleased]

### Stage 18 — Production Deployment & Final Launch
- Added production deployment manifests and static SPA fallback routing: `apps/web/vercel.json`, `apps/web/public/_redirects`, `apps/api/Dockerfile`, `apps/api/.dockerignore`, `apps/api/start.sh`, `apps/api/requirements.txt`, and free-tier Blueprint `render.yaml`.
- Hardened runtime configuration (`apps/api/app/core/config.py`, `apps/api/app/db/session.py`, `apps/web/src/config/env.ts`, `multiplayerConnectionManager.ts`): automatic `postgres://`/`postgresql://` normalization to `postgresql+psycopg://`, enforced >=32-char non-placeholder `JWT_SECRET_KEY`, explicit `CORS_ORIGINS` & WebSocket `Origin` allowlists in production, automatic `app_debug = False` in production, preserved warm DB health pooling, and `wss://`/relative proxy WebSocket resolution.
- Added automated Alembic migration chain (`20261212_0001`–`20261214_0007`), production security config, and WebSocket URL resolution tests (`apps/api/tests/test_production_release.py`, `apps/web/tests/ProductionConfig.test.ts`).
- Completed end-to-end free-tier deployment guide (`docs/deployment.md`) covering Vercel + Render + Neon PostgreSQL, admin promotion SQL, `pg_dump`/`pg_restore` backup recovery, and multiplayer scaling limits, alongside updated [README.md](./README.md).

### Stage 17 — Final UI/UX, Accessibility & Device Optimization
- Refined the NEON VEIL cyberpunk design system (`tokens.css`, `globals.css`, `index.html`) with unified `:focus-visible` rings, touch-target tokens, `overflow-x: clip` horizontal overflow protection, and full parity between the in-app `reducedMotion` setting (`data-reduced-motion="true"`) and OS `prefers-reduced-motion`.
- Consolidated reusable UI primitives by expanding `NeonButton` (`sm`/`md`/`lg` sizing), `GlassPanel`, and `GameViewportLayout` (Skip-to-Content link, `#main-content` landmark, wrapping responsive `topSlot`) and adding `EmptyState`, `CyberModal` (`role="dialog"`, Escape close, auto-focus), and `PageHeader`.
- Polished responsive mobile/tablet/desktop layouts and accessibility across `LandingPage`, `MainMenuPage`, `GameHudOverlay` (`role="progressbar"` HP/Boss bars, `aria-live="polite"` combat alerts, compact mobile HUD), `PauseMenuOverlay` (auto-focus on Resume), `ProgressionPage` (inline accessible auth validation with `aria-invalid` & `role="alert"`), `AchievementsPage`, `LeaderboardPage`, `CoopHudOverlay`, and `AdminSecurityPage`.
- Added automated responsive/accessibility tests (`apps/web/tests/UiAccessibilityResponsive.test.tsx`) and comprehensive UI/device guidelines (`docs/ui-design-system.md`).

### Stage 16 — Anti-Cheat, Security Hardening & Competitive Ranking
- Strengthened server-authoritative gameplay validation in `apps/api/app/services/coop_session.py` and `progression_service.py` (movement delta & teleportation rejection, dead-player warp/self-heal rejection, strict weapon catalog & anomaly strike caps, solo mission XP/kill/boss validation, and server-side match audit persistence).
- Built modular `AntiCheatService` (`apps/api/app/services/anti_cheat_service.py`) with persistent `SecurityEvent`, `ModerationActionLog`, and `MatchAuditRecord` tables (Alembic migration `20261214_0007`), configurable suspicion point weights, 15-minute graduated temporary cooldowns without single-event permanent bans, WebSocket flood disconnects (`4408`), and HTTP security headers (`main.py`).
- Extended the existing Global Leaderboard (`leaderboard_service.py`, `LeaderboardPage.tsx`, `@neon-veil/shared/constants/ranking.ts`) with Seasonal Competitive Ranking (`S1-SIGNAL-ZERO`), deterministic Elo + performance rating calculation (`ranking_service.py`), 6 competitive tiers, tier filters, W/L records, personal match ledger (`GET /api/v1/leaderboard/competitive/me`), and truthful `awaitingMatchIntegration` state when zero ranked matches exist.
- Added administrator-restricted Moderation & Security Dashboard (`apps/api/app/api/v1/endpoints/admin.py`, `apps/web/src/pages/AdminSecurityPage.tsx` at `/admin/security`) strictly gated by DB-verified `require_admin_user` (`403 ADMIN_REQUIRED`), plus comprehensive Stage 16 tests (`test_security_anticheat_ranking.py`, `rankingContracts.test.ts`, `SecurityRankingDashboard.test.tsx`) and documentation (`docs/security-anticheat-ranking.md`).

### Stage 15 — Advanced Multiplayer Gameplay
- Added cooperative multiplayer session, player movement sync, enemy/boss target sync, objective sync, team chat, individual reward, and match history contracts in `@neon-veil/shared` (`constants/multiplayer.ts`, `types/multiplayer.ts`, `contracts/bridge.ts`).
- Built authoritative backend cooperative match engine (`apps/api/app/services/coop_session.py`) and verified server reward claim pipeline (`apps/api/app/services/coop_rewards.py`, `POST /api/v1/multiplayer/sessions/claim-reward`, `GET /api/v1/multiplayer/history`) with per-weapon damage caps, rate limits, HTML-escaped team chat, duplicate `coop:{session_id}` guard, and `team_player` achievement integration (`apps/api/tests/test_coop_gameplay.py`).
- Added Phaser 3 remote teammate rendering (`RemotePlayerAvatar.ts`) and throttled `CoopSyncController.ts` bridge sync inside `ForgottenDistrictScene.ts` (`packages/game/tests/coopSync.test.ts`).
- Built frontend Team HUD (`CoopHudOverlay.tsx`), teammate vitals, shared wave/objective controls, HTML-safe team chat, reconnection indicator, Victory/Defeat overlays, Co-op Match History panel, and integration tests (`apps/web/tests/CoopGameplay.test.tsx`).

### Stage 14 — Performance Optimization & Release Preparation
- Implemented route-based `React.lazy` + `Suspense` splitting (`apps/web/src/app/router.tsx`) and Rollup `manualChunks` (`apps/web/vite.config.ts`), cutting initial entry chunk size from `2,008.73 kB` (`566.57 kB` gzip) down to `105.88 kB` (`31.09 kB` gzip) while isolating `vendor-phaser` (`1,208.02 kB`) strictly to game routes.
- Optimized Phaser 3 simulation loops (`ProjectileSystem.ts`, `EnemyAISystem.ts`) using cached trigonometry and squared-distance bounds, hardened VFX scene-shutdown guards (`CombatVfxSystem.ts`), and added `this.tweens.killAll()` cleanup in `ForgottenDistrictScene.ts`.
- Eliminated per-request SQLAlchemy `create_engine` pool creation in `apps/api/app/db/session.py` via cached `Engine`/`sessionmaker` pooling and clean lifespan disposal (`app/main.py`), cached achievement definition sync per bind, bounded `SlidingWindowRateLimiter` bucket memory, and added `MultiplayerHub.shutdown()` + selective lobby broadcasts.
- Added [.env.production.example](.env.production.example), [docs/deployment.md](docs/deployment.md), [docs/performance-report.md](docs/performance-report.md), production logging tuning (`logging.py`), and regression tests (`apps/api/tests/test_performance_security.py`).

### Stage 13 — Achievements & Global Leaderboard
- Added configurable achievement catalog across 7 categories (`combat`, `mission`, `boss`, `exploration`, `weapon`, `progression`, `multiplayer`), 5 rarity tiers, and 6 leaderboard category definitions in `@neon-veil/shared` (`constants/achievements.ts`, `types/achievements.ts`).
- Implemented persistent SQLAlchemy achievement models (`AchievementDefinition`, `PlayerAchievement`) and Alembic migration `20261214_0006` with indexed summary columns (`bosses_defeated_count`, `unlocked_achievement_count`, `multiplayer_victories`) on `player_progressions`.
- Added server-authoritative achievement evaluation (`achievement_service.py`, `GET /api/v1/achievements`, `POST /api/v1/achievements/claim`) tied into verified progression events (`mission-complete`, skill/weapon upgrades, world unlocks) with duplicate reward prevention (`reward_granted` + `processed_reward_ids`) and sliding-window API rate limiting (`core/rate_limit.py`).
- Built real SQL-ranked Global Leaderboard (`leaderboard_service.py`, `GET /api/v1/leaderboard`) with tie handling (`1, 1, 3`), pagination, per-user rank highlights, strict PII exclusion, and truthful `available: false` handling for unimplemented co-op match victories.
- Built cyberpunk `AchievementsPage` (`/achievements`) and `LeaderboardPage` (`/leaderboard`) interfaces, Redux slice (`achievementsSlice.ts`), Main Menu links, Vitest/Pytest suites, and protocol documentation (`docs/achievements-leaderboard.md`).

### Stage 12 — Multiplayer Foundation
- Added shared multiplayer event contracts, room/presence/session types, capacity bounds (`2–4`), exponential backoff helpers, and runtime envelope validators in `@neon-veil/shared` (`constants/multiplayer.ts`, `types/multiplayer.ts`, `API_PATHS_MULTIPLAYER`).
- Built FastAPI WebSocket multiplayer hub (`apps/api/app/services/multiplayer_service.py`, `apps/api/app/api/v1/endpoints/multiplayer.py`, `apps/api/app/schemas/multiplayer.py`) with optional JWT authentication, live player presence tracking, unique room lifecycle (`create_room`, `join_room`, `leave_room`, `set_ready`, `start_session`), duplicate membership & full/closed room guards, Quick Match matchmaking, host migration, and disconnect cleanup.
- Built reusable frontend `MultiplayerConnectionManager` (`apps/web/src/services/multiplayerConnectionManager.ts`) featuring duplicate-socket protection, ping/pong heartbeats, exponential backoff reconnection, and deterministic teardown, paired with Redux `multiplayerSlice` and `/multiplayer` cyberpunk Lobby & Matchmaking screen (`MultiplayerLobbyPage.tsx`, `MainMenuPage` entry).
- Added comprehensive Stage 12 automated tests (`packages/shared/tests/multiplayerContracts.test.ts`, `apps/api/tests/test_multiplayer.py`, `apps/web/tests/MultiplayerLobby.test.tsx`) and full protocol/deployment documentation (`docs/multiplayer.md`).

### Stage 11 — Boss Battles, Advanced Enemy AI & Combat Intelligence
- Upgraded enemy AI in `@neon-veil/game` (`lineOfSight.ts`, `EnemyAISystem.ts`) to a reusable 9-state behavioral machine (`idle`, `patrol`, `detection`, `chase`, `attack`, `retreat`, `search`, `take_damage`, `death`) with anti-stuck obstacle flank steering, LOS-broken search memory, and stun/recovery windows.
- Expanded enemy archetypes (`enemies.ts`, `EnemyUnit.ts`) with distinct **Cyber Soldier**, **Assassin**, **Heavy Guard**, **Ranged Hunter**, and **Elite Commander** units alongside backward-compatible Security Drones and Heavy Units, complete with procedural visual chassis and alert telemetry (`!` / `?`).
- Built reusable multi-phase Boss Battle Architecture (`BOSS_CATALOG`, `bossLogic.ts`, `BossEntity.ts`, `BossSystem.ts`) introducing **BOSS 01 — THE WARDEN** (heavy energy spread, telegraphed ground shockwave, Aegis Shield defense, Phase 3 orbital plasma bombardment) and **BOSS 02 — PHANTOM ZERO** (telegraphed phase dash, spiral/crossfire bursts, Phantom Cloak defensive mode, Phase 3 singularity vortex) with 3 health-gated combat phases and overheat vulnerability windows.
- Integrated Boss Raids (`mission-11-warden-citadel`, `mission-12-phantom-zenith`) into `MissionManager` (`defeat_boss` objective), `WorldCommandMap`, `GameHudOverlay` (Phase 1–3 Boss Battle HUD, shield/vulnerability badges, telegraph warnings), `MissionResultOverlay` bounty banners, and `AudioManager` (`boss_*` synthesized SFX).
- Extended `apps/api` (`PlayerProgression` + Alembic migration `20261212_0005`, `world_progression.py`, `progression_service.py`) to persist `defeated_boss_ids`, validate boss-to-mission claims, and grant first-clear Weapon Credit bounties once per boss defeat.
- Verified with expanded Stage 11 Vitest (`advancedEnemyAi.test.ts`, `bossSystem.test.ts`, `BossBattleHud.test.tsx`), Pytest (`test_boss_mission_unlocks_and_defeat_persistence`), TypeScript checks, production Vite build, and live browser gameplay verification.

### Stage 10 — Audio Engine, Sound Effects & Cinematic Polish
- Built centralized multi-channel `AudioManager` (`@neon-veil/shared` / `@neon-veil/game`) using 100% original Web Audio API procedural synthesis (`AUDIO_ATTRIBUTION`), `GainNode` buses (`master`, `music`, `sfx`, `ambient`), procedural `AudioBuffer` caching, and per-cue cooldown throttling.
- Integrated 7 synthesized cyberpunk music tracks (`menu`, `mission_select`, `gameplay`, `combat`, `boss`, `victory`, `failure`) with smooth crossfading, route-aware switching (`GameViewportLayout`), dynamic wave/boss combat transitions, and environment-tuned ambient loops (`startAmbient`).
- Wired player (`player_step`, `player_damage`, `player_heal`, `player_death`, `player_level_up`), combat (`weapon_fire`, `weapon_reload`, `weapon_switch`, `hit_confirm`, `enemy_destroyed`, `explosion`), enemy (`enemy_move`, `enemy_alert`, `enemy_attack`, `enemy_damage`), and environment (`door_open`, `terminal_activate`, `collect_item`, `alarm_warning`) SFX directly to real gameplay events.
- Added persistent 4-channel Audio & Accessibility controls (`Master`, `Music`, `Sound Effects`, `Ambient`, `Mute`, `Audio On/Off`, `Reduced Motion`) in `SettingsPanel` & `settingsSlice`, plus HUD/Pause quick mute buttons, floating damage numbers, level-up shockwave aura, camera flashes, and non-blocking `MissionIntroOverlay` cinematic briefings.
- Verified with expanded Stage 10 Vitest suites (`audioManager.test.ts`, `settingsSlice.test.ts`, `AudioCinematics.test.tsx`).

### Stage 9 — World Exploration, Multiple Missions & Environment System
- Implemented shared multi-environment & 10-mission progression catalog (`ENVIRONMENT_CATALOG`, `WORLD_MISSION_METADATA`, `evaluateEnvironmentUnlocks`, `evaluateMissionUnlocks`) spanning 5 distinct cyberpunk environments (**Neon City**, **Underground Sector**, **Abandoned Industrial Zone**, **Cyber Research Facility**, **Rooftop District**).
- Built reusable `EnvironmentManager`, parameterized `EnvironmentRenderer`, environment-tuned `AtmosphereSystem` weather (`rain`, `spores`, `embers`, `data_motes`, `high_wind`), interactive security bulkhead doors, and timed hazard zones inside `@neon-veil/game` (`ForgottenDistrictScene`), expanding `MISSION_CATALOG` from 2 to 10 playable campaign and optional side-op missions.
- Extended `apps/api` (`PlayerProgression` + Alembic migration `20261212_0004`, `world_progression.py`, JWT-protected `POST /api/v1/progression/world/select`) to persist and validate unlocked environments, unlocked missions, completion/replay history (`mission_results`), and unauthorized locked mission protection.
- Built futuristic tactical `WorldCommandMap`, `EnvironmentSvgPreview`, `WorldMapPage` (`/world`), Main Menu World Map entry, HUD environmental event banners, and Mission Result sector-unlock notifications.
- Added comprehensive Vitest (`worldEnvironments.test.ts`, `WorldMapFlow.test.tsx`) and Pytest (`test_world_environment_unlocks_validation_and_mission_replay`) suites.

### Stage 8 — Inventory, Weapon Collection & Weapon Upgrade System
- Implemented centralized weapon catalog (`WEAPON_CATALOG` across 8 fictional weapons in 6 categories: Pistol, SMG, Shotgun, Assault Rifle, Sniper Rifle, Special) and 5 rarity classifications (`common`, `uncommon`, `rare`, `epic`, `legendary`) in `@neon-veil/shared`.
- Implemented 6-channel weapon calibration upgrades (`damage`, `fire_rate`, `magazine`, `reload_speed`, `accuracy`, `recoil_control`) with progressive Weapon Credit costs, Rank 4+ prerequisites, `computeEffectiveWeaponStats`, and mission/XP/level-based `evaluateWeaponUnlocks`.
- Upgraded `@neon-veil/game` (`WeaponSystem`, `CombatSystem`, `DamageSystem`, `PlayerStatsSystem`, `ForgottenDistrictScene`) so equipped loadout slots 1–3, upgraded stats, scatter pellets, crit multipliers, and recoil damping affect live combat.
- Extended `apps/api` (`PlayerProgression` + Alembic migration `20261212_0003`, `weapon_inventory.py`, JWT-protected `POST /api/v1/progression/weapons/equip` and `POST /api/v1/progression/weapons/upgrades`) with server-side ownership, credit, prerequisite, and duplicate transaction validation.
- Built cyberpunk `WeaponInventoryPanel`, procedural `WeaponSvgPreview`, `ArsenalPage` (`/arsenal`), Main Menu Arsenal entry, HUD weapon rarity pills, and Mission Result unlock notifications.
- Added Stage 8 Vitest (`weaponInventory.test.ts`, `ArsenalInventory.test.tsx`) and Pytest verification suites.

### Stage 7 — Player Progression, XP Levels & Skill Upgrade System
- Implemented canonical progressive XP leveling curve (`calculateXpRequiredForLevel`, `computeLevelProgress`) and 6 skill upgrade definitions (`health_boost`, `combat_damage`, `tactical_speed`, `advanced_reload`, `critical_strike`, `defensive_armor`) in `@neon-veil/shared`.
- Implemented centralized `PlayerStatsSystem` in `@neon-veil/game` wiring all 6 skill upgrades directly into live gameplay (Max Integrity, Movement Speed, Weapon Damage, Reload Duration, Critical Hit Chance/Burst VFX, and Armor Mitigation) plus level-up detection (`GAME_LEVEL_UP`).
- Extended `apps/api` with `User` model, Alembic migration `20261212_0002`, `/api/v1/auth/*` endpoints using existing Argon2id + PyJWT `security.py`, JWT-protected `/api/v1/progression*` endpoints, server-side upgrade point & max-rank validation (`POST /api/v1/progression/upgrades`), and duplicate reward claim idempotency (`reward_claim_id`).
- Built interactive cyberpunk `SkillTree`, `ProgressionPage` (`/progression` profile, XP bar, live attributes, cloud sync), Main Menu entry, and animated HUD level-up notifications.
- Added comprehensive Vitest and Pytest verification suites (`playerStats.test.ts`, `ProgressionDashboard.test.tsx`, expanded `test_progression.py`).

### Stage 6 — Mission System, Objectives & Level Progression
- Implemented modular `MissionManager` and `MISSION_CATALOG` (`mission-01-signal-breach`, `mission-02-veil-lockdown`) supporting all 5 objective types (`eliminate`, `survive_waves`, `reach_location`, `collect_items`, `activate_points`), notifications, XP reward calculations, failure states, and restart support.
- Added procedural `MissionInteractables` (Encrypted Signal Core pickups, Veil Relay Terminal nodes, and Checkpoint Waypoint beacons) and `WaveManager` configurable multi-wave enemy progression with intermissions.
- Added FastAPI progression persistence (`PlayerProgression` SQLAlchemy model, Alembic migration `20261212_0001`, `GET /api/v1/progression`, `POST /api/v1/progression/mission-complete`) and non-sensitive Redux/local progression sync (`progressionSlice`).
- Upgraded `GameHudOverlay` with mission title, real-time objective checklist, wave counter, player XP/level, and mission notifications; added `MissionResultOverlay` for Mission Completed (XP breakdown, Continue, Replay, Main Menu) and Mission Failed (failure reason, Retry, Main Menu).
- Enabled `CONTINUE` on `MainMenuPage` whenever saved progression exists and added Vitest + Pytest verification suites.

### Stage 5 — Combat System, Weapons and Enemy AI
- Implemented modular combat architecture in `@neon-veil/game`: `CombatSystem`, `WeaponSystem`, `ProjectileSystem` (object-pooled), `DamageSystem`, `HealthSystem`, `EnemyAISystem`, `CombatVfxSystem`, and `CombatAudioSystem`.
- Implemented mouse aiming, left-click shooting, 3 balanced weapons (**MK-IV Pulse Pistol**, **VX-9 Carbine**, **ARC-7 Plasma Lance**), weapon switching (`1`/`2`/`3`), ammunition & reload (`R`), muzzle flashes, projectile trails, hit sparks, and explosions.
- Implemented 3 enemy archetypes (**Security Drone**, **Cyber Soldier**, **Heavy Security Unit**) with patrol routes, line-of-sight wall blocking (`lineOfSight.ts`), ranged spacing, attack cooldowns, and return-to-patrol behavior.
- Upgraded `GameHudOverlay` with live Integrity bar, current weapon, ammo/reload state, and nearby threats counter; added `GameOverOverlay` with Restart District and Main Menu actions.
- Added comprehensive Vitest suites (`combatSystems.test.ts`, `CombatHud.test.tsx`).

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
