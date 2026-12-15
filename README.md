# NEON VEIL: THE LAST SIGNAL

> A browser-based cyberpunk action RPG built with React, Phaser 3, FastAPI, and PostgreSQL.
>
> **Developed by Praveen MP**

---

## Overview

**NEON VEIL: THE LAST SIGNAL** is a top-down / isometric-inspired 2.5D cyberpunk action RPG running natively in modern browsers. Players step into the role of **Kaelen Voss**, an exiled signal-runner infiltrating the rain-slicked lower wards and corporate spires of **Aethelgard-9** to trace a mysterious dormant transmission known as *The Last Signal* before the city's neural grid collapses.

This repository is structured as a progressive, production-grade monorepo built in verified stages—never rushed or monolithically generated.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Frontend** | React 19, Vite, TypeScript, Tailwind CSS, Redux Toolkit, React Router, Axios, Lucide Icons |
| **Game Engine** | Phaser 3, TypeScript, procedural audio synthesis & Web Audio SFX (`@neon-veil/game`) |
| **Backend API** | Python 3.12+, FastAPI, Uvicorn ASGI, Pydantic v2 (`apps/api`) |
| **Persistence** | PostgreSQL, SQLAlchemy 2, Alembic (migrations `20261212_0001`–`20261214_0007`) |
| **Authentication & Security** | JWT (HS256), Argon2id (`pwdlib`), DB-verified admin RBAC, Anti-Cheat suspicion auditing, rate limiting |
| **Testing & QA** | Pytest + FastAPI TestClient/WebSocket, Vitest + React Testing Library (`jsdom`) |
| **Deployment Policy** | 100% free-tier compatible (Vercel Hobby + Render Free Docker + Neon Free PostgreSQL); zero paid dependencies |

---

## Monorepo Architecture

```text
neon-veil/
├── apps/
│   ├── web/                # React + Vite + TypeScript + Tailwind CSS shell, menus, HUD, auth UI
│   └── api/                # Python + FastAPI + SQLAlchemy 2 + Alembic + Pytest backend
├── packages/
│   ├── game/               # Phaser 3 + TypeScript real-time action RPG engine
│   └── shared/             # Shared domain constants, event contracts, and TypeScript DTOs
├── docs/
│   ├── architecture.md     # System architecture, engine-UI bridge, and data flow
│   ├── game-design.md      # Core Game Design Document (GDD)
│   ├── roadmap.md          # Progressive stages & 80–100+ meaningful commit plan
│   └── git-workflow.md     # Branching model and Conventional Commits standard
├── tests/
│   ├── integration/        # Cross-service API + contract integration tests
│   └── e2e/                # Browser end-to-end verification suites
├── .env.example            # Environment variable template (no real secrets)
├── .editorconfig           # Formatting consistency across editors
├── .gitignore              # VCS exclusions for Node, Python, IDE, and env artifacts
├── CHANGELOG.md            # Record of completed stages and milestones
└── README.md               # Project entry point
```

---

## Development Workflow

We follow a strict **staged engineering workflow** and **GitFlow-inspired branching model**:

- **`main`**: Production-ready, verified milestone releases only.
- **`develop`**: Active integration branch where completed, verified feature branches converge.
- **`feat/*`, `fix/*`, `docs/*`, `refactor/*`, `test/*`, `chore/*`**: Short-lived, focused branches merged into `develop` after verification.
- **Conventional Commits**: Every commit uses semantic prefixes (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `style:`, `perf:`) and represents a real, coherent unit of work.
- **Stage Gate Rule**: Each stage must be tested, documented, and verified before moving to the next stage.

See [docs/git-workflow.md](./docs/git-workflow.md) and [docs/roadmap.md](./docs/roadmap.md) for full details.

---

## Implemented Features (Stages 1–18)

- **Core Cyberpunk Experience:** Atmospheric Landing, Main Menu, Story Briefing, Settings (master/music/SFX/ambient audio channels, mute, graphics quality, reduced motion), and Credits (*Developed by Praveen MP*).
- **Action RPG Engine (Phaser 3):** Responsive movement, camera tracking, multi-archetype AI (`Security Drone`, `Cyber Soldier`, `Assassin`, `Heavy Guard`, `Ranged Hunter`, `Elite Commander`), 3-phase telegraphed Boss Battles (`THE WARDEN`, `PHANTOM ZERO`), environmental hazards/relays across 5 sectors (`Neon City`, `Underground Sector`, `Abandoned Industrial Zone`, `Cyber Research Facility`, `Rooftop District`).
- **Progression, Arsenal & World Map:** XP leveling, 6-node Skill Tree affecting live gameplay stats, 8 fictional weapons across 5 rarity tiers, per-weapon stat upgrades, world unlocking & mission replay.
- **Online Cooperative Multiplayer:** FastAPI WebSocket rooms (`2–4` players), Quick Match, live remote teammate avatars (`RemotePlayerAvatar`), server-authoritative co-op combat/objectives, HTML-escaped Team Chat, verified co-op match history & rewards.
- **Achievements, Competitive Ranking & Anti-Cheat:** 12 persistent achievements, Global Leaderboard with Seasonal Competitive MMR (`S1-SIGNAL-ZERO`) & 6 tiers, Anti-Cheat telemetry & gradual cooldowns, and a strictly administrator-restricted Moderation & Security Dashboard (`/admin/security`).
- **Accessibility & Production Readiness:** Unified dark neon design tokens, Skip-to-Content & keyboard focus management, ARIA progressbars/live alerts, responsive breakpoints, Docker/Render/Vercel/Neon deployment configurations, and full automated test suites.

---

## Setup & Deployment Direction

> **Current Status:** Stage 18 (Production Deployment & Final Launch preparation) complete cleanly on local verification. See [Production Deployment Guide](./docs/deployment.md) for free-tier cloud setup (Vercel + Render + Neon PostgreSQL) and troubleshooting.

### 1. Environment Variables

```bash
cp .env.example .env
```

Update local PostgreSQL credentials (`DATABASE_URL` or `POSTGRES_*`) and generate a local `JWT_SECRET_KEY`. Never commit `.env` or real secrets.

### 2. Frontend & Game Engine (`apps/web`, `packages/game`, `packages/shared`)

```bash
npm install
npm run dev:web
```

Verification commands:

```bash
npm run typecheck
npm run build
npm run test:js
```

### 3. Backend API & Database (`apps/api`)

```bash
cd apps/api
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health check & tests:

- `GET http://127.0.0.1:8000/api/v1/health` — confirms the API is running and reports honest PostgreSQL connectivity (`connected: true/false` without faking DB availability).
- Run backend tests with `pytest -v` inside `apps/api`.
- Once PostgreSQL is running and `DATABASE_URL` is configured in `.env`, Alembic commands (`alembic current`, `alembic upgrade head`) connect via `apps/api/alembic/env.py`.

---

## Documentation Index

- [System Architecture](./docs/architecture.md)
- [Production Deployment & Launch Guide](./docs/deployment.md)
- [UI Design System & Accessibility](./docs/ui-design-system.md)
- [Anti-Cheat, Security & Competitive Ranking](./docs/security-anticheat-ranking.md)
- [Performance Report (Stage 14)](./docs/performance-report.md)
- [Multiplayer Architecture & WebSocket Contracts](./docs/multiplayer.md)
- [Achievements & Global Leaderboard](./docs/achievements-leaderboard.md)
- [Game Design Document](./docs/game-design.md)
- [Progressive Roadmap & Commit Strategy](./docs/roadmap.md)
- [Git Workflow & Branching Policy](./docs/git-workflow.md)
- [Changelog](./CHANGELOG.md)

---

## Identity & Credits

- **Title:** NEON VEIL: THE LAST SIGNAL
- **Developer:** **Developed by Praveen MP**
- **Repository:** <https://github.com/praveenAppuss/neon-veil.git>
