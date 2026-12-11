# Game Engine (`packages/game`)

Core real-time action RPG engine for **NEON VEIL: THE LAST SIGNAL**, powered by **Phaser 3** and **TypeScript**.

## Responsibilities

- Scene lifecycle management (boot, title backdrop, sector zones, pause/overlay transitions)
- Real-time player movement, aiming, melee/ranged combat, dash, and cybernetic abilities
- Enemy AI state machines, boss encounters, and wave/spawn orchestration
- Tilemaps, lighting/neon shaders, particle VFX, camera shake, and spatial audio triggers
- Typed bridge (`src/bridge/`) to synchronize state with the React HUD without coupling Phaser internals to React components

## Directory Layout

- `src/config/` — Engine configuration, physics constants, input bindings
- `src/core/` — Game container initialization, state machine, asset registry
- `src/entities/` — Player, enemies, bosses, NPCs, projectiles, pickups
- `src/scenes/` — Phaser scenes (`BootScene`, `SectorScene`, etc.)
- `src/systems/` — Combat, collision, AI, loot, VFX, audio systems
- `src/bridge/` — Typed event bus between Phaser 3 and `apps/web`
- `src/utils/` — Math, geometry, pooling, and helper utilities
- `assets/` — Sprites, tilesets, audio effects, shaders (local/open-license assets)
- `tests/` — Unit and deterministic simulation tests
