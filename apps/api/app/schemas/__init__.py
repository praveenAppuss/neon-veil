"""Pydantic request and response schemas."""

from app.schemas.auth import AuthTokenResponse, LoginRequest, RegisterRequest, UserSummary
from app.schemas.common import ErrorDetail, ErrorResponse
from app.schemas.health import DatabaseHealthResponse, HealthResponse
from app.schemas.progression import (
    MissionCompletionRequest,
    PlayerAttributesResponse,
    ProgressionResponse,
    PurchaseUpgradeRequest,
)

__all__ = [
    "AuthTokenResponse",
    "DatabaseHealthResponse",
    "ErrorDetail",
    "ErrorResponse",
    "HealthResponse",
    "LoginRequest",
    "MissionCompletionRequest",
    "PlayerAttributesResponse",
    "ProgressionResponse",
    "PurchaseUpgradeRequest",
    "RegisterRequest",
    "UserSummary",
]
