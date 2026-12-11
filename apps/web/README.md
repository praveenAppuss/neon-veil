# Web Frontend (`apps/web`)

Browser application shell, HUD, menus, authentication views, character progression UI, and settings for **NEON VEIL: THE LAST SIGNAL**.

## Planned Stack

- **Framework:** React + TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Integration:** Hosts the `@neon-veil/game` Phaser 3 canvas and communicates via the typed event bridge and REST API client.

## Directory Layout

- `src/app/` — Root application shell, router, and providers
- `src/components/` — Reusable UI primitives and cyberpunk HUD widgets
- `src/features/` — Domain-grouped UI modules (auth, saves, inventory, credits, settings)
- `src/hooks/` — Custom React hooks and game-bridge bindings
- `src/services/` — Typed HTTP clients for the FastAPI backend
- `src/styles/` — Tailwind configuration and theme tokens
- `src/types/` — Frontend-specific TypeScript interfaces
- `public/` — Static public assets (icons, manifest, fonts)
