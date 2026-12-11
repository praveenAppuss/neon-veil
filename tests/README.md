# Cross-Layer Tests (`tests`)

Repository-level integration and end-to-end verification suites for **NEON VEIL: THE LAST SIGNAL**.

## Scope

- `integration/` — API + database + contract compatibility tests across `apps/api` and `packages/shared`
- `e2e/` — Full browser verification covering auth flows, HUD rendering, Phaser boot, gameplay loop, and save persistence

> Note: Unit tests specific to each package live alongside their package (`apps/api/tests/`, `packages/game/tests/`, and `apps/web/`).
