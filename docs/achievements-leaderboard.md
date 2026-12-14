# Achievements & Global Leaderboard — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

## 1. Achievement System Architecture

- **Canonical Catalog (`packages/shared/src/constants/achievements.ts` & `apps/api/app/services/achievement_service.py`):**
  12 configurable achievements spanning all 7 categories:
  - **Combat:** `first_blood` (+50 XP), `unstoppable_hunter` (+250 XP)
  - **Mission:** `mission_accepted` (+75 XP), `veteran_operative` (+400 XP)
  - **Boss:** `boss_slayer` (+250 XP), `apex_protocol` (+600 XP)
  - **Exploration:** `sector_scout` (+120 XP), `explorer_aethelgard` (+350 XP)
  - **Weapon:** `arsenal_collector` (+120 XP), `weapon_specialist` (+220 XP)
  - **Progression:** `signal_ascendant` (+180 XP)
  - **Multiplayer:** `team_player` (+200 XP)
- **Database Schema (`20261214_0006_add_achievements_and_leaderboard_indexes.py`):**
  - `achievement_definitions`: stores canonical achievement metadata.
  - `player_achievements`: stores per-player progress, `is_unlocked`, `unlocked_at` timestamp, `xp_rewarded`, and `reward_granted` boolean with unique constraint `uq_player_achievement_profile_id(profile_key, achievement_id)`.
- **Security & Reward Integrity:**
  - Progress and unlocks are evaluated strictly server-side from verified progression mutations (`mission-complete`, `weapons/upgrades`, `upgrades`, `world/select`, and `GET /api/v1/achievements`).
  - Clients cannot self-award achievements or bypass conditions.
  - `POST /api/v1/achievements/claim` grants XP only for unlocked, unclaimed records and blocks duplicate rewards via `reward_granted` and `processed_reward_ids`.

## 2. Global Leaderboard (`apps/api/app/services/leaderboard_service.py`)

- **Endpoint:** `GET /api/v1/leaderboard?category=<id>&page=1&page_size=10` (rate-limited via `SlidingWindowRateLimiter`, optional JWT highlights `isCurrentUser` & computes `currentPlayer` rank across pages).
- **Categories:** `level`, `total_xp`, `missions_completed`, `bosses_defeated`, `achievements`, and `multiplayer_victories`.
- **Ranking Rules & Tie Handling:** Uses standard competition ranking (`1, 1, 3`) on indexed progression columns joined with active `users` (`User.is_active == True`), excluding all sensitive fields (`email`, `hashed_password`).
- **Truthful Unavailability:** `multiplayer_victories` returns `available: false` with empty entries until online co-op match results are recorded in future multiplayer combat stages.
