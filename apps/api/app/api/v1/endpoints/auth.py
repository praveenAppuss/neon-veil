from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import Settings, get_bearer_token_claims, get_db, get_settings
from app.schemas.auth import AuthTokenResponse, LoginRequest, RegisterRequest, UserSummary
from app.services.auth_service import (
    authenticate_user,
    get_authenticated_user,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new player account",
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    return register_user(db, payload, settings)


@router.post("/login", response_model=AuthTokenResponse, summary="Authenticate and obtain JWT token")
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthTokenResponse:
    return authenticate_user(db, payload, settings)


@router.get("/me", response_model=UserSummary, summary="Return authenticated user profile")
def read_me(
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> UserSummary:
    return get_authenticated_user(db, claims)
