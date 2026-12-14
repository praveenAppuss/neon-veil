from __future__ import annotations

from typing import Any

from fastapi import Depends, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.security import get_bearer_token_claims
from app.db.session import get_db
from app.models.user import User


def get_authenticated_active_user(
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> User:
    subject = str(claims.get("sub", ""))
    if not subject.startswith("user:"):
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_TOKEN",
            message="Invalid authentication subject.",
        )
    try:
        user_id = int(subject.split(":", 1)[1])
    except ValueError as exc:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="INVALID_TOKEN",
            message="Invalid authentication subject.",
        ) from exc

    user = db.get(User, user_id)
    if user is None:
        raise AppError(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="USER_NOT_FOUND",
            message="Authenticated user account not found.",
        )
    if not user.is_active:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_DISABLED",
            message="Account access has been disabled.",
        )
    return user


def require_admin_user(
    current_user: User = Depends(get_authenticated_active_user),
) -> User:
    """Strictly requires an active database administrator role for moderation routes."""
    if current_user.role != "admin":
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ADMIN_REQUIRED",
            message="Administrator authorization is required for this resource.",
        )
    return current_user


__all__ = [
    "Settings",
    "get_authenticated_active_user",
    "get_bearer_token_claims",
    "get_db",
    "get_settings",
    "require_admin_user",
]
