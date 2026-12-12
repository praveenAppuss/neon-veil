from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import status

from app.core.exceptions import AppError
from app.models.progression import PlayerProgression

STARTER_WEAPON_IDS: tuple[str, ...] = ("pistol", "assault_rifle", "energy_weapon")
DEFAULT_EQUIPPED_LOADOUT: list[str | None] = ["pistol", "assault_rifle", "energy_weapon"]

WEAPON_UPGRADE_COSTS: dict[str, tuple[int, int]] = {
    "damage": (35, 25),
    "fire_rate": (35, 25),
    "magazine": (30, 20),
    "reload_speed": (30, 20),
    "accuracy": (30, 20),
    "recoil_control": (25, 20),
}

ALL_WEAPON_IDS: tuple[str, ...] = (
    "pistol",
    "assault_rifle",
    "energy_weapon",
    "smg_vector",
    "shotgun_breacher",
    "sniper_rail",
    "smg_phantom",
    "special_nova",
)

MAX_WEAPON_UPGRADE_RANK = 5


def default_unlock_history() -> list[dict[str, str]]:
    now_iso = datetime.now(timezone.utc).isoformat()
    return [
        {"weapon_id": weapon_id, "unlocked_at": now_iso, "source": "Starter Issue"}
        for weapon_id in STARTER_WEAPON_IDS
    ]


def default_weapon_upgrade_ranks() -> dict[str, int]:
    return {stat: 0 for stat in WEAPON_UPGRADE_COSTS}


def normalize_weapon_upgrades(raw: Any) -> dict[str, dict[str, int]]:
    normalized: dict[str, dict[str, int]] = {}
    if not isinstance(raw, dict):
        return normalized
    for weapon_id, stats in raw.items():
        if weapon_id not in ALL_WEAPON_IDS or not isinstance(stats, dict):
            continue
        clean_stats: dict[str, int] = {}
        for stat_id in WEAPON_UPGRADE_COSTS:
            val = stats.get(stat_id, 0)
            rank = int(val) if isinstance(val, (int, float)) else 0
            rank = max(0, min(MAX_WEAPON_UPGRADE_RANK, rank))
            if rank > 0:
                clean_stats[stat_id] = rank
        if clean_stats:
            normalized[weapon_id] = clean_stats
    return normalized


def ensure_inventory_initialized(record: PlayerProgression) -> None:
    owned = [w for w in (record.owned_weapon_ids or []) if w in ALL_WEAPON_IDS]
    for starter in STARTER_WEAPON_IDS:
        if starter not in owned:
            owned.append(starter)
    record.owned_weapon_ids = owned

    loadout_raw = list(record.equipped_loadout or [])
    loadout: list[str | None] = []
    for idx in range(3):
        candidate = loadout_raw[idx] if idx < len(loadout_raw) else DEFAULT_EQUIPPED_LOADOUT[idx]
        loadout.append(candidate if isinstance(candidate, str) and candidate in owned else None)
    if all(slot is None for slot in loadout):
        loadout = list(DEFAULT_EQUIPPED_LOADOUT)
    record.equipped_loadout = loadout

    record.weapon_upgrades = normalize_weapon_upgrades(record.weapon_upgrades)

    history = list(record.weapon_unlock_history or [])
    known_history_ids = {
        entry.get("weapon_id")
        for entry in history
        if isinstance(entry, dict) and isinstance(entry.get("weapon_id"), str)
    }
    now_iso = datetime.now(timezone.utc).isoformat()
    for weapon_id in owned:
        if weapon_id not in known_history_ids:
            history.append(
                {
                    "weapon_id": weapon_id,
                    "unlocked_at": now_iso,
                    "source": "Starter Issue"
                    if weapon_id in STARTER_WEAPON_IDS
                    else "Progression Sync",
                }
            )
    record.weapon_unlock_history = history


def evaluate_weapon_unlocks(record: PlayerProgression, source: str) -> list[str]:
    ensure_inventory_initialized(record)
    owned = list(record.owned_weapon_ids or [])
    completed = set(record.completed_mission_ids or [])
    total_xp = int(record.total_xp or 0)
    level = int(record.level or 1)

    checks: dict[str, bool] = {
        "smg_vector": level >= 2 or total_xp >= 200,
        "shotgun_breacher": "mission-01-blackout-relay" in completed or level >= 3,
        "sniper_rail": total_xp >= 520,
        "smg_phantom": "mission-02-signal-purge" in completed or level >= 4,
        "special_nova": "mission-02-signal-purge" in completed and level >= 4,
    }

    newly_unlocked: list[str] = []
    history = list(record.weapon_unlock_history or [])
    now_iso = datetime.now(timezone.utc).isoformat()

    for weapon_id, unlocked in checks.items():
        if unlocked and weapon_id not in owned:
            owned.append(weapon_id)
            newly_unlocked.append(weapon_id)
            history.append(
                {
                    "weapon_id": weapon_id,
                    "unlocked_at": now_iso,
                    "source": source,
                }
            )

    if newly_unlocked:
        record.owned_weapon_ids = owned
        record.weapon_unlock_history = history
    return newly_unlocked


def equip_weapon_slot(
    record: PlayerProgression,
    weapon_id: str | None,
    slot_index: int,
) -> None:
    ensure_inventory_initialized(record)
    if slot_index not in (0, 1, 2):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_LOADOUT_SLOT",
            message="Weapon slot index must be 0, 1, or 2.",
        )

    owned = set(record.owned_weapon_ids or [])
    if weapon_id is not None:
        if weapon_id not in ALL_WEAPON_IDS:
            raise AppError(
                status_code=status.HTTP_400_BAD_REQUEST,
                code="INVALID_WEAPON_ID",
                message=f"Unknown weapon id '{weapon_id}'.",
            )
        if weapon_id not in owned:
            raise AppError(
                status_code=status.HTTP_400_BAD_REQUEST,
                code="WEAPON_NOT_OWNED",
                message=f"Weapon '{weapon_id}' is locked and not owned.",
            )

    loadout = list(record.equipped_loadout or list(DEFAULT_EQUIPPED_LOADOUT))
    if weapon_id is None:
        # Ensure at least one weapon stays equipped in loadout
        remaining = sum(1 for i, w in enumerate(loadout) if i != slot_index and w is not None)
        if remaining == 0:
            raise AppError(
                status_code=status.HTTP_400_BAD_REQUEST,
                code="LAST_EQUIPPED_WEAPON",
                message="At least one weapon must remain equipped.",
            )
        loadout[slot_index] = None
    else:
        existing_idx = loadout.index(weapon_id) if weapon_id in loadout else -1
        if existing_idx >= 0 and existing_idx != slot_index:
            loadout[existing_idx] = loadout[slot_index]
        loadout[slot_index] = weapon_id

    record.equipped_loadout = loadout


def purchase_weapon_upgrade_for_record(
    record: PlayerProgression,
    weapon_id: str,
    stat_id: str,
    transaction_id: str,
) -> bool:
    """Applies a validated weapon upgrade. Returns True if newly applied, False if duplicate tx."""
    ensure_inventory_initialized(record)
    processed_tx = list(record.processed_upgrade_tx_ids or [])
    if transaction_id in processed_tx:
        return False

    if weapon_id not in ALL_WEAPON_IDS:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_WEAPON_ID",
            message=f"Unknown weapon id '{weapon_id}'.",
        )
    if stat_id not in WEAPON_UPGRADE_COSTS:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_WEAPON_UPGRADE_STAT",
            message=f"Unknown weapon upgrade stat '{stat_id}'.",
        )
    if weapon_id not in set(record.owned_weapon_ids or []):
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="WEAPON_NOT_OWNED",
            message=f"Weapon '{weapon_id}' must be unlocked before upgrading.",
        )

    upgrades = normalize_weapon_upgrades(record.weapon_upgrades)
    weapon_ranks = dict(upgrades.get(weapon_id, {}))
    current_rank = weapon_ranks.get(stat_id, 0)
    if current_rank >= MAX_WEAPON_UPGRADE_RANK:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="MAX_WEAPON_UPGRADE_RANK",
            message=f"'{weapon_id}' '{stat_id}' is already at maximum rank.",
        )

    total_weapon_ranks = sum(weapon_ranks.values())
    if current_rank >= 3 and int(record.level or 1) < 2 and total_weapon_ranks < 4:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="WEAPON_UPGRADE_PREREQUISITE_NOT_MET",
            message="Rank 4+ requires Pilot Level 2 or 4 total upgrades on this weapon.",
        )

    base_cost, cost_step = WEAPON_UPGRADE_COSTS[stat_id]
    cost = base_cost + current_rank * cost_step
    if int(record.weapon_credits or 0) < cost:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INSUFFICIENT_WEAPON_CREDITS",
            message=f"Requires {cost} Weapon Credits.",
        )

    record.weapon_credits = int(record.weapon_credits or 0) - cost
    weapon_ranks[stat_id] = current_rank + 1
    upgrades[weapon_id] = weapon_ranks
    record.weapon_upgrades = upgrades
    processed_tx.append(transaction_id)
    record.processed_upgrade_tx_ids = processed_tx
    return True
