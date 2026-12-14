from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class LevelProgress:
    level: int
    current_level_xp: int
    xp_for_next_level: int


def calculate_xp_required_for_level(level: int) -> int:
    safe_level = max(1, level)
    return 200 + (safe_level - 1) * 120


def compute_level_progress(total_xp: int) -> LevelProgress:
    remaining = max(0, total_xp)
    level = 1
    required = calculate_xp_required_for_level(level)

    while remaining >= required:
        remaining -= required
        level += 1
        required = calculate_xp_required_for_level(level)

    return LevelProgress(
        level=level,
        current_level_xp=remaining,
        xp_for_next_level=required,
    )
