# Performance Optimization Report — Stage 14

> **Developer:** Developed by Praveen MP

All metrics below are directly measured from repository builds and code inspections on branch `feature/performance-release-preparation`.

---

## 1. Frontend Bundle & Loading Optimization

| Metric | Before (Stage 13 Baseline) | After (Stage 14) | Change |
| :--- | :--- | :--- | :--- |
| **Initial Entry JS Chunk (`index-*.js`)** | `2,008.73 kB` (`566.57 kB` gzip) | `105.88 kB` (`31.09 kB` gzip) | **-94.7% raw / -94.5% gzip** |
| **Main Thread Vendor Split** | Bundled inline inside `index.js` | `vendor-react` (`315.37 kB` / `100.51 kB` gzip), `vendor-state` (`87.43 kB`), `vendor-icons` (`14.86 kB`) | Cached independently |
| **Phaser 3 Engine Chunk (`vendor-phaser`)** | Downloaded on `/` Landing Page | `1,208.02 kB` (`332.18 kB` gzip) deferred strictly to `/play` & `/engine` | **Zero Phaser download on menus** |
| **Production Sourcemaps in `dist/`** | `13,499.39 kB` | `0 kB` (`sourcemap: false`) | **-13.5 MB static artifact bloat** |
| **Production Vite Build Time** | `20.20s` | `17.43s` | **-2.77s (-13.7%)** |

### Key Frontend Changes
- Converted 12 secondary & gameplay routes in `apps/web/src/app/router.tsx` to `React.lazy` + `Suspense` (`LoadingState` fallback), keeping `/` and `/menu` fast.
- Added Rollup `manualChunks` in `apps/web/vite.config.ts` isolating `phaser`, `react`/`react-router`, `@reduxjs/toolkit`/`axios`, and `lucide-react`.
- Wrapped `WeaponSvgPreview` and `EnvironmentSvgPreview` in `React.memo` and memoized `fallbackProgression` in `AchievementsPage.tsx`.

---

## 2. Game Engine Optimizations (`packages/game`)

- **Projectile Loop (`ProjectileSystem.ts`):**
  - Replaced per-frame `Phaser.Math.Distance.Between` (`Math.sqrt`) and `Math.cos`/`Math.sin` recalculations across up to `72` pooled projectiles with cached `cosAngle`, `sinAngle`, and squared-distance `maxRangeSq` checks, plus early-exit when `activeCount === 0`.
- **Enemy AI Hot Loop (`EnemyAISystem.ts`):**
  - Replaced `Phaser.Math.Distance.Between` calls in `getSummary`, `runPatrol`, `search`, and stuck detection with squared-distance comparisons.
- **VFX & Teardown Safety (`CombatVfxSystem.ts`, `CombatSystem.ts`, `ForgottenDistrictScene.ts`):**
  - Guarded VFX emission against inactive/destroyed scenes (`canEmit()`, `vfxSystem.destroy()`), reduced particle bursts under `reducedMotion`, and added `this.tweens.killAll()` on scene `SHUTDOWN`.

---

## 3. Backend & Multiplayer Optimizations (`apps/api`)

- **SQLAlchemy Connection Pool Fix (`app/db/session.py`, `app/main.py`):**
  - **Bottleneck Fixed:** `get_session_factory()` and `probe_database_health()` previously invoked `create_engine(...)` on every HTTP request, leaking pooled connections. Added URL-keyed cached `Engine`/`sessionmaker` pooling (`pool_size=5`, `max_overflow=10`, `pool_recycle=1800`) and `dispose_cached_engines()` on FastAPI lifespan shutdown.
- **Achievement Sync Caching (`achievement_service.py`):**
  - Skipped redundant per-request `achievement_definitions` table updates once verified per DB engine (`_SYNCED_ENGINE_IDS`).
- **Rate Limiter & WebSocket Lifecycle (`rate_limit.py`, `multiplayer_service.py`):**
  - Bounded `SlidingWindowRateLimiter` bucket memory by pruning stale keys when >2048 clients accumulate.
  - Made `MultiplayerHub` broadcast `rooms_list` selectively to unseated lobby clients, added `shutdown()` cleanup during FastAPI teardown, and enforced atomic connection removal before async room broadcasts.

---

## 4. Remaining Known Limitations

- Backend runtime benchmarks were not load-tested against a live external PostgreSQL cluster (`test_performance_security.py` verified pooling, pruning, and shutdown in Pytest).
- `MultiplayerHub` uses single-instance process memory (`--workers 1`); multi-node horizontal scaling requires a shared broker such as Redis in a later stage.
- Client-side `npm run build` did not trigger live Chrome Core Web Vitals profiling because manual browser testing was not requested in this stage.
