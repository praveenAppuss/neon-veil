from __future__ import annotations

from typing import Any

from fastapi import status
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.progression_repository import ProgressionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthTokenResponse, LoginRequest, RegisterRequest, UserSummary


def register_user(
    session: Session,
    payload: RegisterRequest,
    settings: Settings,
) -> AuthTokenResponse:
    repo = UserRepository(session)
    existing = repo.exists_username_or_email(payload.username, payload.email)
    if existing is not None:
        raise AppError(
            message="An account with this username or email already exists.",
            code="USER_ALREADY_EXISTS",
            status_code=status.HTTP_409_CONFLICT,
        )

    hashed = hash_password(payload.password)
    user = repo.create(username=payload.username, email=payload.email, hashed_password=hashed)

    # Ensure initial progression record exists for this player.
    ProgressionRepository(session).get_or_create(f"user:{user.id}")

    token = create_access_token(
        subject=f"user:{user.id}",
        settings=settings,
        extra_claims={"username": user.username},
    )
    return AuthTokenResponse(
        access_token=token,
        user=UserSummary(id=user.id, username=user.username, email=user.email),
    )


def authenticate_user(
    session: Session,
    payload: LoginRequest,
    settings: Settings,
) -> AuthTokenResponse:
    repo = UserRepository(session)
    user = repo.get_by_username_or_email(payload.username)
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise AppError(
            message="Invalid username or password.",
            code="INVALID_CREDENTIALS",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    token = create_access_token(
        subject=f"user:{user.id}",
        settings=settings,
        extra_claims={"username": user.username},
    )
    return AuthTokenResponse(
        access_token=token,
        user=UserSummary(id=user.id, username=user.username, email=user.email),
    )


def get_authenticated_user(session: Session, claims: dict[str, Any]) -> UserSummary:
    subject = str(claims.get("sub", ""))
    if not subject.startswith("user:"):
        raise AppError(
            message="Invalid authentication subject.",
            code="INVALID_TOKEN",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    try:
        user_id = int(subject.split(":", 1)[1])
    except ValueError as exc:
        raise AppError(
            message="Invalid authentication subject.",
            code="INVALID_TOKEN",
            status_code=status.HTTP_401_UNAUTHORIZED,
        ) from exc

    user = UserRepository(session).get_by_id(user_id)
    if user is None or not user.is_active:
        raise AppError(
            message="Authenticated user account not found.",
            code="USER_NOT_FOUND",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return UserSummary(id=user.id, username=user.username, email=user.email)
