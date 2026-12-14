from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import Depends, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError

password_hasher = PasswordHash.recommended()
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    """Hashes a plaintext password using Argon2id."""
    return password_hasher.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plaintext password against a stored Argon2id hash."""
    return password_hasher.verify(plain_password, hashed_password)


def create_access_token(
    subject: str,
    settings: Settings | None = None,
    extra_claims: dict[str, Any] | None = None,
) -> str:
    """Creates a signed JWT access token."""
    cfg = settings or get_settings()
    if not cfg.jwt_secret_key:
        raise RuntimeError("JWT secret key is not configured.")

    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=cfg.jwt_access_token_expire_minutes)
    payload: dict[str, Any] = {
        "sub": subject,
        "type": "access",
        "iat": now,
        "exp": expire,
    }
    if extra_claims:
        payload.update(extra_claims)

    return jwt.encode(payload, cfg.jwt_secret_key, algorithm=cfg.jwt_algorithm)


def decode_token(token: str, settings: Settings | None = None) -> dict[str, Any]:
    """Decodes and validates a JWT token."""
    cfg = settings or get_settings()
    if not cfg.jwt_secret_key:
        raise RuntimeError("JWT secret key is not configured.")

    try:
        return jwt.decode(token, cfg.jwt_secret_key, algorithms=[cfg.jwt_algorithm])
    except jwt.InvalidTokenError as exc:
        raise AppError(
            message="Invalid or expired authentication token.",
            code="INVALID_TOKEN",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc


def get_bearer_token_claims(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Dependency structure for protected routes (Stage 3+ user resolution)."""
    if credentials is None:
        raise AppError(
            message="Authentication credentials were not provided.",
            code="UNAUTHORIZED",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return decode_token(credentials.credentials, settings=settings)


def get_optional_bearer_token_claims(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any] | None:
    """Validates Bearer JWT if supplied; returns None when anonymous."""
    if credentials is None:
        return None
    return decode_token(credentials.credentials, settings=settings)
