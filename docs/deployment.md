# Deployment & Release Preparation Guide — NEON VEIL: THE LAST SIGNAL

> **Developer:** Developed by Praveen MP

This guide covers free-tier-compatible production build, database migrations, environment variables, health checks, and runtime startup for **NEON VEIL: THE LAST SIGNAL**.

---

## 1. Required Environment Variables

Use [.env.example](../.env.example) for local development and [.env.production.example](../.env.production.example) as a production template. Never commit `.env` files or real credentials.

| Variable | Side | Required in Prod | Purpose |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | API | Yes (`production`) | Enforces strict secret validation & production logging |
| `APP_DEBUG` | API | Yes (`false`) | Disables verbose debug logs |
| `CORS_ORIGINS` | API | Yes | Comma-separated allowed frontend origins |
| `DATABASE_URL` | API | Yes | PostgreSQL connection URL (`postgresql+psycopg://...`) |
| `JWT_SECRET_KEY` | API | **Mandatory** | HS256 signing key (startup fails in `production` if unset) |
| `VITE_API_BASE_URL` | Web | Yes | Public FastAPI `/api/v1` base URL |
| `VITE_APP_TITLE` | Web | Optional | Application title override |
| `VITE_GAME_DEBUG_OVERLAY` | Web | Yes (`false`) | Disables debug HUD flags in production |

---

## 2. Database Setup & Alembic Migrations (`apps/api`)

Apply all versioned migrations (`20261212_0001` through `20261214_0006`) against PostgreSQL before launching the API:

```powershell
cd apps/api
.\.venv\Scripts\Activate.ps1
alembic upgrade head
alembic current
```

---

## 3. Backend Startup (`apps/api`)

```powershell
cd apps/api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
```

> **Note:** Keep `--workers 1` while `MultiplayerHub` uses single-process memory so all WebSocket clients share the same room directory.

### Health-Check Endpoints
- `GET /api/v1/health` — confirms API uptime and honest PostgreSQL probe (`SELECT 1`).
- `GET /api/v1/multiplayer/status` — confirms WebSocket transport readiness, active room count, and connected player count.

---

## 4. Frontend Build & Hosting (`apps/web`)

```powershell
npm ci
npm run typecheck
npm run build
```

Serve `apps/web/dist/` on any free static host (e.g., Vercel, Cloudflare Pages, Netlify, GitHub Pages) with SPA fallback routing to `index.html`.
For local production preview:
```powershell
npm --workspace=@neon-veil/web run preview -- --host 127.0.0.1 --port 4173
```
