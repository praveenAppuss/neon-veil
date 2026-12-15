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
from app.db.session import get_session_factory
from app.models.user import User
from app.schemas.multiplayer import (
    CoopClaimRewardRequestSchema,
    CoopClaimRewardResponseSchema,
    CoopMatchHistoryResponseSchema,
    MultiplayerRoomsListResponse,
    MultiplayerStatusResponse,
)
from app.services.anti_cheat_service import (
    is_user_temporarily_restricted,
    parse_user_id_from_profile_key,
    record_security_event,
)
from app.services.coop_rewards import claim_coop_session_reward
from app.services.multiplayer_service import MultiplayerError, MultiplayerHub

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
    if settings.app_env == "production":
        origin = (websocket.headers.get("origin") or "").strip().rstrip("/")
        allowed = {o.rstrip("/") for o in settings.cors_origins}
        if origin and origin not in allowed:
            await websocket.close(code=4403, reason="WebSocket origin not allowed")
            return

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

    # If a database session is active for this app, block disabled or restricted accounts.
    user_id = parse_user_id_from_profile_key(player_id)
    if user_id is not None:
        db_override = websocket.app.dependency_overrides.get(get_db)
        db_session: Session | None = None
        db_gen = None
        try:
            if db_override is not None:
                db_gen = db_override()
                db_session = next(db_gen)
            elif settings.database_url:
                db_session = get_session_factory(settings)()
            if db_session is not None:
                user_obj = db_session.get(User, user_id)
                if user_obj is not None:
                    restricted, _ = is_user_temporarily_restricted(user_obj)
                    if not user_obj.is_active or restricted:
                        await websocket.close(
                            code=4403,
                            reason="Account is disabled or temporarily restricted",
                        )
                        return
        except AppError:
            pass
        finally:
            if db_gen is not None:
                db_gen.close()
            elif db_session is not None:
                db_session.close()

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
    except MultiplayerError as exc:
        if exc.code == "SUSPICIOUS_WEBSOCKET_FLOOD" and user_id is not None:
            db_override = websocket.app.dependency_overrides.get(get_db)
            db_session = None
            db_gen = None
            try:
                if db_override is not None:
                    db_gen = db_override()
                    db_session = next(db_gen)
                elif settings.database_url:
                    db_session = get_session_factory(settings)()
                if db_session is not None:
                    record_security_event(
                        db_session,
                        profile_key=player_id,
                        event_type="SUSPICIOUS_WEBSOCKET_FLOOD",
                        details={"reason": exc.message},
                        action_taken="disconnected",
                    )
            except AppError:
                pass
            finally:
                if db_gen is not None:
                    db_gen.close()
                elif db_session is not None:
                    db_session.close()
        await websocket.close(code=4408, reason=exc.code)
    except WebSocketDisconnect:
        logger.debug("Player %s disconnected cleanly.", player_id)
    finally:
        await hub.unregister_connection(player_id)
