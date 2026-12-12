from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_bearer_token_claims, get_db
from app.schemas.progression import (
    EquipWeaponRequest,
    MissionCompletionRequest,
    ProgressionResponse,
    PurchaseUpgradeRequest,
    PurchaseWeaponUpgradeRequest,
    SelectWorldRequest,
)
from app.services.progression_service import (
    equip_weapon,
    get_player_progression,
    purchase_skill_upgrade,
    purchase_weapon_upgrade,
    record_mission_completion,
    select_world,
)

router = APIRouter(prefix="/progression", tags=["progression"])


@router.get("", response_model=ProgressionResponse, summary="Fetch saved player progression")
def read_progression(
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return get_player_progression(db, profile_key=str(claims["sub"]))


@router.post(
    "/mission-complete",
    response_model=ProgressionResponse,
    summary="Persist completed mission rewards and XP",
)
def complete_mission(
    payload: MissionCompletionRequest,
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return record_mission_completion(db, payload, profile_key=str(claims["sub"]))


@router.post(
    "/upgrades",
    response_model=ProgressionResponse,
    summary="Validate and purchase a skill upgrade",
)
def buy_skill_upgrade(
    payload: PurchaseUpgradeRequest,
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return purchase_skill_upgrade(db, payload, profile_key=str(claims["sub"]))


@router.post(
    "/weapons/equip",
    response_model=ProgressionResponse,
    summary="Equip or unequip an owned weapon into a loadout slot",
)
def update_weapon_slot(
    payload: EquipWeaponRequest,
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return equip_weapon(db, payload, profile_key=str(claims["sub"]))


@router.post(
    "/weapons/upgrades",
    response_model=ProgressionResponse,
    summary="Validate and purchase a weapon stat upgrade",
)
def buy_weapon_upgrade(
    payload: PurchaseWeaponUpgradeRequest,
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return purchase_weapon_upgrade(db, payload, profile_key=str(claims["sub"]))


@router.post(
    "/world/select",
    response_model=ProgressionResponse,
    summary="Validate and select an unlocked environment and mission",
)
def choose_world_target(
    payload: SelectWorldRequest,
    claims: dict[str, Any] = Depends(get_bearer_token_claims),
    db: Session = Depends(get_db),
) -> ProgressionResponse:
    return select_world(db, payload, profile_key=str(claims["sub"]))
