# Backend API (`apps/api`)

Authoritative backend service for **NEON VEIL: THE LAST SIGNAL**, built with **Python** and **FastAPI**.

## Planned Stack

- **Web Framework:** FastAPI
- **ORM & Migrations:** SQLAlchemy 2 + Alembic
- **Database:** PostgreSQL
- **Validation:** Pydantic v2
- **Security:** JWT authentication + secure password hashing (Argon2/bcrypt via Passlib or pwdlib)
- **Testing:** Pytest

## Directory Layout

- `app/api/` — Versioned route handlers (`v1/`) and dependency injection
- `app/core/` — Configuration (`pydantic-settings`), security, JWT utilities, logging
- `app/db/` — Async/sync SQLAlchemy engine, session management, base models
- `app/models/` — ORM database models (users, saves, characters, progression, telemetry)
- `app/repositories/` — Data access repositories (`BaseRepository` scaffold)
- `app/schemas/` — Pydantic request/response schemas
- `app/services/` — Business logic isolated from HTTP transport
- `alembic/` — Database schema migrations (`env.py`, `script.py.mako`, `versions/`)
- `tests/` — Pytest unit and API integration suites

## Local Development

```bash
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### PostgreSQL & Health Endpoint

- `GET /api/v1/health` probes the configured `DATABASE_URL` with `SELECT 1`. If PostgreSQL is unavailable or unconfigured locally, the API remains operational for development and honestly reports `database.connected = false` (`status = "unavailable"`).
- Run `pytest -v` inside `apps/api` to verify configuration, security utilities, and API endpoints.
