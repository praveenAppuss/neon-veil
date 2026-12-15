from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[4]
ROOT_ENV_FILE = REPO_ROOT / ".env"


def normalize_database_url(url: str | None) -> str | None:
    """Normalizes managed PostgreSQL URLs (postgres://, postgresql://) to psycopg3 dialect."""
    if not url:
        return url
    trimmed = url.strip()
    if trimmed.startswith("postgres://"):
        return f"postgresql+psycopg://{trimmed[len('postgres://'):]}"
    if trimmed.startswith("postgresql://"):
        return f"postgresql+psycopg://{trimmed[len('postgresql://'):]}"
    return trimmed


class Settings(BaseSettings):
    """Environment-driven application configuration without hardcoded secrets."""

    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_FILE),
        env_file_encoding="utf-8",
        case_sensitive=False,
        populate_by_name=True,
        extra="ignore",
    )

    app_name: str = "NEON VEIL: THE LAST SIGNAL"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    app_debug: bool = True
    app_version: str = "1.0.0"

    api_host: str = "127.0.0.1"
    api_port: int = 8000
    api_v1_prefix: str = "/api/v1"
    run_migrations_on_start: bool = Field(default=False, validation_alias="RUN_MIGRATIONS_ON_START")
    cors_origins_raw: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173",
        validation_alias="CORS_ORIGINS",
    )

    database_url: str | None = Field(default=None, validation_alias="DATABASE_URL")
    postgres_host: str | None = Field(default=None, validation_alias="POSTGRES_HOST")
    postgres_port: int = Field(default=5432, validation_alias="POSTGRES_PORT")
    postgres_db: str | None = Field(default=None, validation_alias="POSTGRES_DB")
    postgres_user: str | None = Field(default=None, validation_alias="POSTGRES_USER")
    postgres_password: str | None = Field(default=None, validation_alias="POSTGRES_PASSWORD")

    jwt_secret_key: str | None = Field(default=None, validation_alias="JWT_SECRET_KEY")
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30
    jwt_refresh_token_expire_days: int = 7

    @model_validator(mode="after")
    def assemble_defaults(self) -> "Settings":
        if not self.database_url and all(
            [self.postgres_host, self.postgres_db, self.postgres_user, self.postgres_password]
        ):
            self.database_url = (
                f"postgresql+psycopg://{self.postgres_user}:{self.postgres_password}"
                f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
            )
        else:
            self.database_url = normalize_database_url(self.database_url)

        if self.app_env == "production":
            self.app_debug = False
            if not self.jwt_secret_key:
                raise ValueError("JWT_SECRET_KEY must be set in production environments.")
            lowered_secret = self.jwt_secret_key.lower()
            if (
                lowered_secret.startswith("replace_with")
                or lowered_secret.startswith("changeme")
            ):
                raise ValueError("JWT_SECRET_KEY must not use a placeholder value in production.")
            if len(self.jwt_secret_key) < 32:
                raise ValueError("JWT_SECRET_KEY must be at least 32 characters in production.")
            if not self.cors_origins or "*" in self.cors_origins:
                raise ValueError(
                    "CORS_ORIGINS must specify explicit trusted origins (wildcard '*' disallowed in production)."
                )
        elif not self.jwt_secret_key:
            # Ephemeral per-process fallback for local dev/test when .env is absent.
            self.jwt_secret_key = secrets.token_urlsafe(32)

        return self

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins_raw.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
