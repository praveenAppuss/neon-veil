# UI Design System, Accessibility & Device Optimization — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

## 1. Visual Design System Overview

The **NEON VEIL: THE LAST SIGNAL** interface enforces a unified dark cyberpunk design language defined in `apps/web/src/styles/tokens.css`, `apps/web/src/styles/globals.css`, and `apps/web/tailwind.config.ts`:

- **Core Surfaces:** Obsidian (`#05070c`), Charcoal (`#0b0f19`), Surface (`#111827`), Elevated (`#172033`).
- **Accent Palette:** Neon Cyan (`#22d3ee`), Electric Violet (`#a855f7`), Warning Crimson (`#f43f5e`), Emerald Telemetry (`#10b981`).
- **Typography Scale:**
  - Display Headings: `var(--nv-font-display)` (`Rajdhani` / `Orbitron`), responsive `text-2xl sm:text-4xl` (`PageHeader`) and `text-3xl sm:text-5xl lg:text-6xl` (`MainMenuPage`).
  - Body Copy: `var(--nv-font-sans)` (`Inter`, `system-ui`).
  - Telemetry & Controls: `var(--nv-font-mono)` (`JetBrains Mono`, `Cascadia Code`).
- **Motion & Atmospheric Controls:** `var(--nv-ease-cinematic)` screen transitions with deterministic `[data-reduced-motion="true"]` and `@media (prefers-reduced-motion: reduce)` suppression across rain, fog, beacon pulse, unlock shimmer, and loading spinners.

---

## 2. Responsive Breakpoints & Supported Device Layouts

| Breakpoint | Target Devices | Layout Adaptations |
| :--- | :--- | :--- |
| `< 640px` (Default) | Mobile phones (`320px–639px`) | Single-column grids, wrapped top bars (`flex-wrap`), `overflow-x-clip`, compact HUD padding (`p-2.5`), desktop keyboard hints hidden (`hidden md:flex`), >=38px–44px touch targets. |
| `sm` (`640px+`) | Large phones / compact tablets | 2-column card rows (`sm:grid-cols-2`), `sm:px-6` container padding, full display subtitle scale. |
| `md` (`768px+`) | Tablets (`768px–1023px`) | 2-column main menu grid (`md:grid-cols-2`), desktop keyboard control hints & center mission notifications enabled. |
| `lg` (`1024px+`) | Laptops & standard desktops | Multi-pane command dashboards (`ProgressionPage`, `MultiplayerLobbyPage`, `AdminSecurityPage`, `LeaderboardPage`), persistent status cards. |
| `xl` / `max-w-7xl` | Wide desktops & monitors | Centered `max-w-7xl` layout containers preserving clean visual hierarchy without excessive line lengths. |

---

## 3. Reusable UI Components (`apps/web/src/components/`)

- **`NeonButton` (`ui/NeonButton.tsx`):** Unified `primary`, `secondary`, `danger`, `ghost` variants with `sm`/`md`/`lg` touch sizing (`34px` / `38px` / `44px`) and high-contrast `focus-visible` ring.
- **`GlassPanel` (`ui/GlassPanel.tsx`):** Reusable chamfered or rounded dark glass surface with `cyan`, `violet`, `crimson`, or `none` neon rings.
- **`StatusBadge` (`ui/StatusBadge.tsx`):** Consistent status pill combining color, border, dot marker, and text label (never color-only).
- **`PageHeader` (`ui/PageHeader.tsx`):** Standard eyebrow, responsive title, optional subtitle, and wrapping action group.
- **`CyberModal` (`ui/CyberModal.tsx`):** Modal dialog implementing `role="dialog"`, `aria-modal="true"`, Escape-key dismissal, and automatic initial focus placement.
- **`LoadingState`, `ErrorState`, `EmptyState` (`feedback/`):** Accessible `role="status"` / `role="alert"` system state feedback primitives.
- **`GameViewportLayout` (`layout/GameViewportLayout.tsx`):** Root wrapper injecting the Skip-to-Content anchor (`#main-content`), `<main>` landmark, route music sync, and `[data-reduced-motion]` state attribute.

---

## 4. Accessibility Improvements

- **Keyboard Navigation & Focus Management:** Global `:focus-visible` outline (`2px solid #22d3ee`), Skip-to-Content anchor (`Skip to content`), automatic focus onto `Resume` in `PauseMenuOverlay`, and Escape close behavior in `CyberModal`.
- **Non-Color-Only Telemetry & Screen Readers:** `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax` on player HP and Boss HP bars (`GameHudOverlay`) and teammate vitals (`CoopHudOverlay`); `aria-pressed` on filter/category toggles (`AchievementsPage`, `LeaderboardPage`); `scope="col"` on leaderboard & admin tables; `role="status" aria-live="polite"` notifications; `role="log" aria-live="polite"` on squad chat history.
- **Form Validation:** `ProgressionPage` auth form provides explicit `aria-label`s, `aria-invalid`, and clear inline `role="alert"` error messages alongside server validation errors.
- **Reduced Motion Parity:** Toggling `reducedMotion` in Settings updates `data-reduced-motion="true"` on the layout root immediately, matching OS `prefers-reduced-motion: reduce`.

---

## 5. Known UI Limitations

- **Phaser Canvas Input on Touch Devices:** While web menus, lobby, co-op tactical HUD, leaderboard, progression, and admin screens are optimized across desktop, tablet, and mobile viewports, the embedded Phaser 3 action combat canvas remains primarily tuned for desktop mouse-and-keyboard (`WASD` + mouse aim/fire); dedicated virtual twin-stick touch joysticks are not included in this release.
- **Live Browser Device Lab:** Responsive layouts, ARIA attributes, reduced-motion toggles, and keyboard modal focus were verified through Vitest/Testing Library component tests rather than physical mobile hardware labs.
