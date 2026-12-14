from __future__ import annotations

import logging
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, Request, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session

from app.api.deps import get_bearer_token_claims, get_db
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import decode_token
from app.schemas.multiplayer import (
    CoopClaimRewardRequestSchema,
    CoopClaimRewardResponseSchema,
    CoopMatchHistoryResponseSchema,
    MultiplayerRoomsListResponse,
    MultiplayerStatusResponse,
)
from app.services.coop_rewards import claim_coop_session_reward
from app.services.multiplayer_service import MultiplayerHub

logger = logging.getLogger("neon_veil.multiplayer.ws")

router = APIRouter(prefix="/multiplayer", tags=["multiplayer"])


def get_hub_from_request(request: Request) -> MultiplayerHub:
    return request.app.state.multiplayer_hub


def get_hub_from_websocket(websocket: WebSocket) -> MultiplayerHub:
    return websocket.app.state.multiplayer_hub


def _resolve_ws_player_identity(
    websocket: WebSocket,
    settings: Settings,
) -> tuple[str, str, bool]:
    """
    Validates optional JWT token without exposing sensitive credential material.
    Falls back to a server-scoped guest operative id when unauthenticated.
    """
    token = websocket.query_params.get("token")
    if not token:
        auth_header = websocket.headers.get("authorization", "")
        if auth_header.lower().startswith("bearer "):
            token = auth_header[7:].strip()

    if token:
        claims = decode_token(token, settings=settings)
        subject = str(claims.get("sub", ""))
        if not subject:
            raise AppError(
                message="Invalid authentication subject.",
                code="INVALID_TOKEN",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        username = str(claims.get("username") or "Agent")
        return subject, username, True

    raw_callsign = websocket.query_params.get("callsign", "")
    suffix = uuid4().hex[:6].upper()
    display_name = raw_callsign.strip()[:28] if raw_callsign.strip() else f"Operative-{suffix[:4]}"
    return f"guest:{suffix}", display_name, False


@router.get(
    "/status",
    response_model=MultiplayerStatusResponse,
    summary="Inspect live multiplayer WebSocket hub status",
)
def get_multiplayer_status(
    hub: MultiplayerHub = Depends(get_hub_from_request),
) -> MultiplayerStatusResponse:
    return MultiplayerStatusResponse(**hub.get_status_snapshot())


@router.get(
    "/rooms",
    response_model=MultiplayerRoomsListResponse,
    summary="List open and in-progress multiplayer rooms and player presence",
)
def list_multiplayer_rooms(
    hub: MultiplayerHub = Depends(get_hub_from_request),
) -> MultiplayerRoomsListResponse:
    return MultiplayerRoomsListResponse(
        rooms=hub.list_rooms(),
        presence=hub.get_presence_snapshot(),
    )


@router.post(
    "/sessions/claim-reward",
    response_model=CoopClaimRewardResponseSchema,
    summary="Claim server-validated rewards from a completed co-op session",
)
def claim_coop_reward_endpoint(
    payload: CoopClaimRewardRequestSchema,
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
    hub: MultiplayerHub = Depends(get_hub_from_request),
) -> CoopClaimRewardResponseSchema:
    return claim_coop_session_reward(
        session=db,
        hub=hub,
        profile_key=str(claims["sub"]),
        session_id=payload.session_id,
    )


@router.get(
    "/history",
    response_model=CoopMatchHistoryResponseSchema,
    summary="Retrieve verified co-op match history for the authenticated player",
)
def get_coop_history_endpoint(
    _: None = Depends(enforce_rate_limit),
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    hub: MultiplayerHub = Depends(get_hub_from_request),
) -> CoopMatchHistoryResponseSchema:
    entries = hub.get_match_history(str(claims["sub"]))
    return CoopMatchHistoryResponseSchema(entries=entries)


@router.websocket("/ws")
async def multiplayer_websocket_endpoint(
    websocket: WebSocket,
    settings: Settings = Depends(get_settings),
) -> None:
    try:
        player_id, display_name, is_authenticated = _resolve_ws_player_identity(
            websocket=websocket,
            settings=settings,
        )
    except AppError:
        await websocket.close(code=4401, reason="Invalid authentication token")
        return
    except RuntimeError:
        await websocket.close(code=1011, reason="Authentication configuration unavailable")
        return

    hub = get_hub_from_websocket(websocket)
    await websocket.accept()
    await hub.register_connection(
        websocket=websocket,
        player_id=player_id,
        display_name=display_name,
        is_authenticated=is_authenticated,
    )

    try:
        while True:
            try:
                data = await websocket.receive_json()
            except ValueError:
                await hub.handle_raw_event(player_id, None)
                continue
            await hub.handle_raw_event(player_id, data)
    except WebSocketDisconnect:
        logger.debug("Player %s disconnected cleanly.", player_id)
    finally:
        await hub.unregister_connection(player_id)
