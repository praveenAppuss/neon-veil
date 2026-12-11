# NEON VEIL: THE LAST SIGNAL

> A browser-based cyberpunk action RPG built with React, Phaser 3, FastAPI, and PostgreSQL.
>
> **Developed by Praveen MP**

---

## Overview

**NEON VEIL: THE LAST SIGNAL** is a top-down / isometric-inspired 2.5D cyberpunk action RPG running natively in modern browsers. Players step into the role of **Kaelen Voss**, an exiled signal-runner infiltrating the rain-slicked lower wards and corporate spires of **Aethelgard-9** to trace a mysterious dormant transmission known as *The Last Signal* before the city's neural grid collapses.

This repository is structured as a progressive, production-grade monorepo built in verified stages—never rushed or monolithically generated.

---

## Planned Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Web Frontend** | React, Vite, TypeScript, Tailwind CSS |
| **Game Engine** | Phaser 3, TypeScript |
| **Backend API** | Python, FastAPI, Pydantic v2 |
| **Persistence** | PostgreSQL, SQLAlchemy 2, Alembic |
| **Authentication** | JWT (Access & Refresh tokens), Argon2/bcrypt password hashing |
| **Testing & QA** | Pytest, Vitest / Jest, Playwright (E2E) |
| **Dependencies Policy** | Open, compatible, stable packages; no paid APIs, paid assets, or paid hosting without explicit approval |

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

## Setup Direction (Progressive Stages)

> **Current Status:** Stage 1 (Monorepo & Documentation Foundation) is complete. Application runtime dependencies will be installed progressively starting in Stage 2.

Once toolchains are bootstrapped in upcoming stages:

1. **Environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update local PostgreSQL credentials and generate a local `JWT_SECRET_KEY`.
2. **Backend (`apps/api`):** Create a Python virtual environment, install FastAPI/SQLAlchemy/Alembic/Pytest dependencies, run Alembic migrations, and launch Uvicorn.
3. **Frontend & Game Engine (`apps/web`, `packages/game`, `packages/shared`):** Install Node workspace dependencies, run type-checking/unit tests, and start the Vite development server.

---

## Documentation Index

- [System Architecture](./docs/architecture.md)
- [Game Design Document](./docs/game-design.md)
- [Progressive Roadmap & Commit Strategy](./docs/roadmap.md)
- [Git Workflow & Branching Policy](./docs/git-workflow.md)
- [Changelog](./CHANGELOG.md)

---

## Identity & Credits

- **Title:** NEON VEIL: THE LAST SIGNAL
- **Developer:** **Developed by Praveen MP**
- **Repository:** <https://github.com/praveenAppuss/neon-veil.git>
