from __future__ import annotations

from typing import Any

from fastapi import status
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.progression_repository import ProgressionRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import AuthTokenResponse, LoginRequest, RegisterRequest, UserSummary
from app.services.anti_cheat_service import is_user_temporarily_restricted


def _to_user_summary(user: User) -> UserSummary:
    restricted, until = is_user_temporarily_restricted(user)
    role_val = "admin" if user.role == "admin" else "player"
    return UserSummary(
        id=user.id,
        username=user.username,
        email=user.email,
        role=role_val,
        is_restricted=restricted,
        restricted_until=until.isoformat() if restricted and until is not None else None,
    )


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
    # Public registrations are strictly scoped to standard 'player' role.
    user = repo.create(username=payload.username, email=payload.email, hashed_password=hashed)

    # Ensure initial progression record exists for this player.
    ProgressionRepository(session).get_or_create(f"user:{user.id}")

    token = create_access_token(
        subject=f"user:{user.id}",
        settings=settings,
        extra_claims={"username": user.username, "role": "player"},
    )
    return AuthTokenResponse(
        access_token=token,
        user=_to_user_summary(user),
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
    if not user.is_active:
        raise AppError(
            message="Account access has been disabled.",
            code="ACCOUNT_DISABLED",
            status_code=status.HTTP_403_FORBIDDEN,
        )

    token = create_access_token(
        subject=f"user:{user.id}",
        settings=settings,
        extra_claims={"username": user.username, "role": user.role},
    )
    return AuthTokenResponse(
        access_token=token,
        user=_to_user_summary(user),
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
    return _to_user_summary(user)
