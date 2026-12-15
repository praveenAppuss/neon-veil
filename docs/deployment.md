# Production Deployment & Launch Guide — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

This guide provides the complete free-tier-first architecture, hosting setup, database migration workflow, security checklist, WebSocket notes, backup/recovery steps, and troubleshooting for **NEON VEIL: THE LAST SIGNAL**.

---

## 1. Production Architecture Overview

| Layer | Implemented Stack | Deployment Role |
| :--- | :--- | :--- |
| **Web Shell & Menus** | React 19, Vite, TypeScript, Tailwind CSS, Redux Toolkit, Axios | Static SPA assets (`apps/web/dist/`) with route-level code splitting & SPA fallback routing. |
| **Action RPG Engine** | Phaser 3, TypeScript (`@neon-veil/game`), `@neon-veil/shared` | Client-side 2D/2.5D simulation, combat, bosses, procedural audio, remote teammate interpolation (`vendor-phaser` lazy chunk). |
| **API & WebSocket Hub** | Python 3.12, FastAPI, Uvicorn ASGI (`--workers 1`), Pydantic v2 | REST APIs (`/api/v1/*`), JWT auth (Argon2id + HS256), Anti-Cheat engine, Competitive Ranking, Admin dashboard, and `WS /api/v1/multiplayer/ws`. |
| **Persistent Database** | PostgreSQL (`postgresql+psycopg://`), SQLAlchemy 2, Alembic (`20261212_0001`–`20261214_0007`) | Accounts, progression, arsenal, world unlocks, achievements, leaderboard, competitive seasons, security logs, and match audits. |

---

## 2. Recommended Free-Tier Hosting Strategy (Zero Paid Infrastructure)

| Tier | Selected Free Provider | Why Selected & Verified Constraints |
| :--- | :--- | :--- |
| **Frontend Static SPA** | **Vercel (Hobby Free)** *(Alternative: Cloudflare Pages / Netlify)* | Global CDN, automatic HTTPS, zero sleep, 100 GB bandwidth/mo, no credit card required; [apps/web/vercel.json](../apps/web/vercel.json) supplies SPA rewrites & immutable asset caching; [apps/web/public/\_redirects](../apps/web/public/_redirects) supports Cloudflare Pages / Netlify. |
| **FastAPI Backend + WS** | **Render (Free Web Service)** *(Blueprint: [render.yaml](../render.yaml))* | Supports Docker ([apps/api/Dockerfile](../apps/api/Dockerfile)), native TLS (`https://` + `wss://`), zero credit card, automatic `/api/v1/health` checks; **Limitations:** sleeps after `15 minutes` of inactivity (`~30–50s` cold start), 750 free instance-hours/month, and runs **1 Uvicorn worker** (`--workers 1`) so in-memory `MultiplayerHub` rooms/presence remain unified. |
| **PostgreSQL Database** | **Neon (Free Serverless Postgres)** *(Alternative: Supabase Free)* | 0.5 GB persistent storage, always-free branch without Render's 90-day DB expiry, standard TLS (`?sslmode=require`), no credit card required. Cold wakeups take ~1–3s (`connect_timeout=5` configured in [session.py](../apps/api/app/db/session.py)). |

---

## 3. Environment Variables Reference

Use [.env.example](../.env.example) for local development and [.env.production.example](../.env.production.example) for production. Never commit `.env` files or credentials.

| Variable | Side | Required in Prod | Description & Validation Rules |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | API | **Yes** (`production`) | Disables debug mode (`app_debug=False`), enforces strong secrets, strict CORS & WebSocket `Origin` validation. |
| `APP_DEBUG` | API | **Yes** (`false`) | Coerced to `false` automatically when `APP_ENV=production`. |
| `CORS_ORIGINS` | API | **Yes** | Exact comma-separated allowed frontend URLs (e.g. `https://neon-veil.vercel.app`). Wildcard `*` is rejected in production. |
| `DATABASE_URL` | API | **Yes** | PostgreSQL connection URI (`postgres://` or `postgresql://` is automatically normalized to `postgresql+psycopg://`); include `?sslmode=require` on Neon/Supabase. |
| `JWT_SECRET_KEY` | API | **Mandatory** | Minimum 32-character cryptographic secret (`python -c "import secrets; print(secrets.token_hex(32))"`). Placeholders are rejected. |
| `RUN_MIGRATIONS_ON_START` | API | Optional (`true`) | When `true`, [apps/api/start.sh](../apps/api/start.sh) executes `alembic upgrade head` prior to Uvicorn boot. |
| `VITE_API_BASE_URL` | Web | **Yes** | Public backend API base URL (e.g. `https://neon-veil-api.onrender.com/api/v1`). |
| `VITE_WS_BASE_URL` | Web | Optional | Explicit `wss://.../api/v1` override if WS edge differs from `VITE_API_BASE_URL`. |
| `VITE_GAME_DEBUG_OVERLAY` | Web | **Yes** (`false`) | Disables developer overlays in production builds. |

---

## 4. Step-by-Step Deployment Instructions

### Step A — Database Setup (Neon Free PostgreSQL)
1. Create a free Neon project (PostgreSQL 16+) and copy its pooled/direct connection string with `?sslmode=require`.
2. Run Alembic migrations against the production database from a trusted shell (or set `RUN_MIGRATIONS_ON_START=true` on first deploy):
   ```powershell
   cd apps/api
   $env:DATABASE_URL = "postgresql+psycopg://<USER>:<PASS>@<NEON_HOST>/<DB>?sslmode=require"
   alembic upgrade head
   alembic current
   ```
   *(All 7 revisions `20261212_0001` through `20261214_0007` are verified sequentially.)*
3. **Admin Account Promotion (Manual & Audited):** Public `/api/v1/auth/register` strictly assigns `role = 'player'`. Register your administrator account normally, then promote only that specific account directly via SQL:
   ```sql
   UPDATE users SET role = 'admin' WHERE username = 'your_admin_username';
   ```

### Step B — Backend Deployment (Render Free Web Service)
1. Connect GitHub repo `https://github.com/praveenAppuss/neon-veil` on Render using [render.yaml](../render.yaml) (or manually create a **Docker Web Service** pointing to `apps/api/Dockerfile` with Docker context `apps/api`).
2. Configure environment variables in the Render dashboard (`APP_ENV=production`, `APP_DEBUG=false`, `RUN_MIGRATIONS_ON_START=true`, `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS=https://<your-vercel-domain>`).
3. Verify startup health endpoints:
   - `GET https://<your-api-host>/api/v1/health` -> expects `{"status":"ok", "database":{"connected":true,"status":"connected"}}`
   - `GET https://<your-api-host>/api/v1/multiplayer/status` -> expects `{"status":"online", "transport":"websocket"}`

### Step C — Frontend Deployment (Vercel Free Hobby)
1. Import the GitHub repository in Vercel and configure:
   - **Root Directory:** `.` (monorepo root) or install from root with workspace build:
   - **Install Command:** `npm ci`
   - **Build Command:** `npm run build`
   - **Output Directory:** `apps/web/dist`
   - *Note:* Copy [apps/web/vercel.json](../apps/web/vercel.json) rules or set Root Directory cleanly; if Vercel Root Directory is `apps/web`, install dependencies from monorepo root (`cd ../.. && npm ci`) and output `dist`.
2. Add Environment Variables:
   - `VITE_API_BASE_URL=https://<your-api-host>/api/v1`
   - `VITE_GAME_DEBUG_OVERLAY=false`
3. Deploy, then add your resulting `https://<your-vercel-app>.vercel.app` URL into the Render backend `CORS_ORIGINS` env var.

---

## 5. Local Production Build & Startup Verification

```powershell
# Frontend & shared packages production build + local preview
npm ci
npm run typecheck
npm run test:js
npm run build
npm --workspace=@neon-veil/web run preview -- --host 127.0.0.1 --port 4173

# Backend ASGI startup verification
cd apps/api
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v tests
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1 --proxy-headers
```

---

## 6. WebSocket Configuration & Multiplayer Limitations

- `buildMultiplayerWsUrl()` automatically upgrades `https://` -> `wss://` (and resolves relative `/api/v1` proxy URLs against `window.location.origin`).
- FastAPI `/api/v1/multiplayer/ws` validates `Origin` against `CORS_ORIGINS` in `APP_ENV=production` (closing untrusted origins with `4403`).
- **Multiplayer Free-Tier Limitations:**
  1. Render Free Web Service sleeps after `15 minutes` idle; the first player opening the Lobby after sleep will experience a `~30–50s` cold-start before WebSocket/REST connects.
  2. Single-node `--workers 1` holds active rooms, presence, and in-progress co-op sessions in RAM. Restarting or redeploying the container clears active in-flight rooms (persisted DB progression, competitive match history, achievements, and security events remain intact in PostgreSQL).
  3. Horizontal multi-instance scaling would require external Redis Pub/Sub synchronization in a future stage.

---

## 7. Backup, Recovery & Troubleshooting

- **Database Backups:** Neon Free provides point-in-time branch history; additionally create logical backups cleanly with PostgreSQL CLI tools:
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --file=neon_veil_backup_$(date +%F).dump
  # Restore into a fresh target DB:
  pg_restore --clean --if-exists --no-owner --dbname="$TARGET_DATABASE_URL" neon_veil_backup_YYYY-MM-DD.dump
  ```
- **Common Issues:**
  - *CORS or WebSocket `4403` error:* Ensure `CORS_ORIGINS` matches the exact deployed frontend origin (`https://...`, no trailing slash).
  - *API fails on startup in production:* Verify `JWT_SECRET_KEY` is >= 32 characters and not a template placeholder, and `CORS_ORIGINS` is not `*`.
  - *DB `unavailable` in `/api/v1/health`:* Confirm `DATABASE_URL` includes `?sslmode=require` for cloud PostgreSQL hosts and IP allowlists permit Render egress.
