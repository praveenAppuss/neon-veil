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
- `app/schemas/` — Pydantic request/response schemas
- `app/services/` — Business logic isolated from HTTP transport
- `alembic/` — Database schema migrations
- `tests/` — Pytest unit and API integration suites
