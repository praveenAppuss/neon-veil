from __future__ import annotations

import pytest

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.security import create_access_token, decode_token, hash_password, verify_password


def test_settings_assemble_postgres_url_from_components() -> None:
    cfg = Settings(
        app_env="test",
        postgres_host="db.local",
        postgres_port=5432,
        postgres_db="neon_veil_test",
        postgres_user="tester",
        postgres_password="test_only_value",
    )
    assert cfg.database_url == "postgresql+psycopg://tester:test_only_value@db.local:5432/neon_veil_test"
    assert cfg.cors_origins == ["http://localhost:5173", "http://127.0.0.1:5173"]


def test_production_requires_jwt_secret() -> None:
    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        Settings(app_env="production", jwt_secret_key=None)


def test_password_hash_and_verify() -> None:
    hashed = hash_password("Cyberpunk2148!")
    assert hashed != "Cyberpunk2148!"
    assert verify_password("Cyberpunk2148!", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_create_and_decode(test_settings: Settings) -> None:
    token = create_access_token(subject="user-42", settings=test_settings)
    claims = decode_token(token, settings=test_settings)
    assert claims["sub"] == "user-42"
    assert claims["type"] == "access"


def test_jwt_invalid_token_raises_app_error(test_settings: Settings) -> None:
    with pytest.raises(AppError) as exc_info:
        decode_token("not-a-valid-jwt", settings=test_settings)
    assert exc_info.value.status_code == 401
    assert exc_info.value.code == "INVALID_TOKEN"
