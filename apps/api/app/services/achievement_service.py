from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from fastapi import status
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.achievement import AchievementDefinition, PlayerAchievement
from app.models.progression import PlayerProgression
from app.repositories.achievement_repository import AchievementRepository
from app.repositories.progression_repository import ProgressionRepository
from app.schemas.achievements import (
    AchievementCategoryLiteral,
    AchievementClaimResponseSchema,
    AchievementRarityLiteral,
    PlayerAchievementItemSchema,
    PlayerAchievementsResponseSchema,
)
from app.services.level_math import compute_level_progress


@dataclass(frozen=True)
class AchievementSpec:
    id: str
    title: str
    description: str
    category: AchievementCategoryLiteral
    rarity: AchievementRarityLiteral
    target_value: int
    xp_reward: int
    condition_label: str


ACHIEVEMENT_SPECS: tuple[AchievementSpec, ...] = (
    AchievementSpec(
        id="first_blood",
        title="First Blood",
        description="Neutralize your first hostile sentinel in Aethelgard-9.",
        category="combat",
        rarity="common",
        target_value=1,
        xp_reward=50,
        condition_label="Eliminate 1 enemy",
    ),
    AchievementSpec(
        id="unstoppable_hunter",
        title="Unstoppable",
        description="Eliminate 100 hostile threats across city operations.",
        category="combat",
        rarity="rare",
        target_value=100,
        xp_reward=250,
        condition_label="Eliminate 100 enemies",
    ),
    AchievementSpec(
        id="mission_accepted",
        title="Mission Accepted",
        description="Complete your first operation and extract safely.",
        category="mission",
        rarity="common",
        target_value=1,
        xp_reward=75,
        condition_label="Complete 1 mission",
    ),
    AchievementSpec(
        id="veteran_operative",
        title="Veteran",
        description="Complete 25 operations for the Signal Resistance.",
        category="mission",
        rarity="epic",
        target_value=25,
        xp_reward=400,
        condition_label="Complete 25 missions",
    ),
    AchievementSpec(
        id="boss_slayer",
        title="Boss Slayer",
        description="Defeat an apex cybernetic commander in a boss raid.",
        category="boss",
        rarity="rare",
        target_value=1,
        xp_reward=250,
        condition_label="Defeat 1 boss",
    ),
    AchievementSpec(
        id="apex_protocol",
        title="Apex Protocol",
        description="Neutralize both THE WARDEN and PHANTOM ZERO.",
        category="boss",
        rarity="legendary",
        target_value=2,
        xp_reward=600,
        condition_label="Defeat 2 unique bosses",
    ),
    AchievementSpec(
        id="sector_scout",
        title="Sector Recon",
        description="Breach security perimeters across 3 distinct city sectors.",
        category="exploration",
        rarity="uncommon",
        target_value=3,
        xp_reward=120,
        condition_label="Unlock 3 sectors",
    ),
    AchievementSpec(
        id="explorer_aethelgard",
        title="Explorer",
        description="Discover all 5 sectors across Aethelgard-9.",
        category="exploration",
        rarity="epic",
        target_value=5,
        xp_reward=350,
        condition_label="Unlock all 5 sectors",
    ),
    AchievementSpec(
        id="arsenal_collector",
        title="Arms Collector",
        description="Acquire 4 distinct weapons in your arsenal.",
        category="weapon",
        rarity="uncommon",
        target_value=4,
        xp_reward=120,
        condition_label="Own 4 weapons",
    ),
    AchievementSpec(
        id="weapon_specialist",
        title="Weapon Specialist",
        description="Install 5 weapon calibration upgrade ranks across your arsenal.",
        category="weapon",
        rarity="rare",
        target_value=5,
        xp_reward=220,
        condition_label="Install 5 weapon upgrades",
    ),
    AchievementSpec(
        id="signal_ascendant",
        title="Signal Ascendant",
        description="Reach Agent Level 5 through tactical mastery.",
        category="progression",
        rarity="uncommon",
        target_value=5,
        xp_reward=180,
        condition_label="Reach Level 5",
    ),
    AchievementSpec(
        id="team_player",
        title="Team Player",
        description="Complete an online co-op multiplayer match with allies.",
        category="multiplayer",
        rarity="rare",
        target_value=1,
        xp_reward=200,
        condition_label="Complete 1 multiplayer match",
    ),
)

VALID_ACHIEVEMENT_CATEGORIES: frozenset[str] = frozenset(
    spec.category for spec in ACHIEVEMENT_SPECS
)
_SYNCED_ENGINE_IDS: set[int] = set()


def sync_achievement_definitions(session: Session) -> None:
    bind = session.get_bind()
    bind_key = id(bind)
    repo = AchievementRepository(session)
    existing = repo.get_definitions_map()
    if bind_key in _SYNCED_ENGINE_IDS and len(existing) == len(ACHIEVEMENT_SPECS):
        return

    for spec in ACHIEVEMENT_SPECS:
        row = existing.get(spec.id)
        if row is None:
            session.add(
                AchievementDefinition(
                    id=spec.id,
                    title=spec.title,
                    description=spec.description,
                    category=spec.category,
                    rarity=spec.rarity,
                    target_value=spec.target_value,
                    xp_reward=spec.xp_reward,
                    condition_label=spec.condition_label,
                )
            )
        else:
            row.title = spec.title
            row.description = spec.description
            row.category = spec.category
            row.rarity = spec.rarity
            row.target_value = spec.target_value
            row.xp_reward = spec.xp_reward
            row.condition_label = spec.condition_label
    session.flush()
    _SYNCED_ENGINE_IDS.add(bind_key)


def _compute_progress_metrics(record: PlayerProgression) -> dict[str, int]:
    total_weapon_ranks = sum(
        sum(int(rank) for rank in stats.values() if isinstance(rank, int))
        for stats in (record.weapon_upgrades or {}).values()
        if isinstance(stats, dict)
    )
    defeated_boss_count = len(set(record.defeated_boss_ids or []))
    unlocked_sector_count = len(set(record.unlocked_environment_ids or ["neon_city"]))
    owned_weapon_count = len(set(record.owned_weapon_ids or []))
    lvl = compute_level_progress(record.total_xp).level

    return {
        "first_blood": int(record.total_eliminations or 0),
        "unstoppable_hunter": int(record.total_eliminations or 0),
        "mission_accepted": int(record.missions_completed_count or 0),
        "veteran_operative": int(record.missions_completed_count or 0),
        "boss_slayer": defeated_boss_count,
        "apex_protocol": defeated_boss_count,
        "sector_scout": unlocked_sector_count,
        "explorer_aethelgard": unlocked_sector_count,
        "arsenal_collector": owned_weapon_count,
        "weapon_specialist": total_weapon_ranks,
        "signal_ascendant": lvl,
        "team_player": int(record.multiplayer_victories or 0),
    }


def _to_item_schema(
    spec: AchievementSpec,
    row: PlayerAchievement,
) -> PlayerAchievementItemSchema:
    clamped = min(spec.target_value, max(0, int(row.progress_value)))
    ratio = round(clamped / spec.target_value, 4) if spec.target_value > 0 else 0.0
    return PlayerAchievementItemSchema(
        id=spec.id,
        title=spec.title,
        description=spec.description,
        category=spec.category,
        rarity=spec.rarity,
        conditionLabel=spec.condition_label,
        progressValue=clamped,
        targetValue=spec.target_value,
        progressRatio=ratio,
        unlocked=bool(row.is_unlocked),
        unlockedAt=row.unlocked_at.isoformat() if row.unlocked_at else None,
        xpReward=spec.xp_reward,
        xpRewarded=int(row.xp_rewarded or 0),
        rewardGranted=bool(row.reward_granted),
    )


def evaluate_player_achievements(
    session: Session,
    record: PlayerProgression,
    *,
    grant_xp: bool = False,
) -> list[PlayerAchievementItemSchema]:
    """
    Evaluates all achievements strictly against authoritative server progression,
    records unlocked achievements cleanly, and optionally grants unclaimed XP rewards once.
    """
    sync_achievement_definitions(session)
    repo = AchievementRepository(session)
    existing_rows = repo.get_player_achievements_map(record.profile_key)

    newly_unlocked: list[PlayerAchievementItemSchema] = []
    processed_claims = list(record.processed_reward_ids or [])

    for _ in range(3):
        metrics = _compute_progress_metrics(record)
        awarded_xp_this_pass = False

        for spec in ACHIEVEMENT_SPECS:
            raw_val = max(0, metrics.get(spec.id, 0))
            clamped_val = min(spec.target_value, raw_val)
            row = existing_rows.get(spec.id)

            if row is None:
                row = PlayerAchievement(
                    profile_key=record.profile_key,
                    achievement_id=spec.id,
                    category=spec.category,
                    rarity=spec.rarity,
                    progress_value=clamped_val,
                    target_value=spec.target_value,
                    is_unlocked=False,
                    unlocked_at=None,
                    xp_rewarded=0,
                    reward_granted=False,
                )
                session.add(row)
                existing_rows[spec.id] = row
            else:
                row.progress_value = max(row.progress_value, clamped_val)
                row.target_value = spec.target_value

            if raw_val >= spec.target_value and not row.is_unlocked:
                row.is_unlocked = True
                row.unlocked_at = datetime.now(timezone.utc)
                newly_unlocked.append(_to_item_schema(spec, row))

            if grant_xp and row.is_unlocked and not row.reward_granted:
                reward_claim_key = f"achv:{spec.id}"
                if reward_claim_key not in processed_claims:
                    row.reward_granted = True
                    row.xp_rewarded = spec.xp_reward
                    processed_claims.append(reward_claim_key)

                    prev_lvl = compute_level_progress(record.total_xp).level
                    record.total_xp += spec.xp_reward
                    new_lvl = compute_level_progress(record.total_xp).level
                    record.level = new_lvl
                    if new_lvl > prev_lvl:
                        record.upgrade_points += new_lvl - prev_lvl
                    awarded_xp_this_pass = True

        if not awarded_xp_this_pass:
            break

    record.processed_reward_ids = processed_claims[-200:]
    record.bosses_defeated_count = len(set(record.defeated_boss_ids or []))
    record.unlocked_achievement_count = sum(
        1 for row in existing_rows.values() if row.is_unlocked
    )
    session.flush()
    return newly_unlocked


def claim_achievement_rewards(
    session: Session,
    profile_key: str,
    achievement_id: str | None = None,
) -> AchievementClaimResponseSchema:
    """
    Grants XP rewards exclusively for achievements already unlocked by verified
    server-side gameplay events. Prevents duplicate claims and client self-awards.
    """
    prog_repo = ProgressionRepository(session)
    record = prog_repo.get_or_create(profile_key)
    evaluate_player_achievements(session, record, grant_xp=False)
    rows_map = AchievementRepository(session).get_player_achievements_map(profile_key)
    processed_claims = list(record.processed_reward_ids or [])

    if achievement_id is not None:
        spec = next((s for s in ACHIEVEMENT_SPECS if s.id == achievement_id), None)
        if spec is None:
            raise AppError(
                status_code=status.HTTP_400_BAD_REQUEST,
                code="INVALID_ACHIEVEMENT_ID",
                message=f"Unknown achievement id '{achievement_id}'.",
            )
        row = rows_map.get(achievement_id)
        if row is None or not row.is_unlocked:
            raise AppError(
                status_code=status.HTTP_400_BAD_REQUEST,
                code="ACHIEVEMENT_LOCKED",
                message=f"Achievement '{spec.title}' is not yet unlocked.",
            )
        target_specs = [spec]
    else:
        target_specs = list(ACHIEVEMENT_SPECS)

    claimed_ids: list[str] = []
    xp_granted = 0
    for spec in target_specs:
        row = rows_map.get(spec.id)
        claim_key = f"achv:{spec.id}"
        if row and row.is_unlocked and not row.reward_granted and claim_key not in processed_claims:
            row.reward_granted = True
            row.xp_rewarded = spec.xp_reward
            processed_claims.append(claim_key)
            claimed_ids.append(spec.id)
            xp_granted += spec.xp_reward

            prev_lvl = compute_level_progress(record.total_xp).level
            record.total_xp += spec.xp_reward
            new_lvl = compute_level_progress(record.total_xp).level
            record.level = new_lvl
            if new_lvl > prev_lvl:
                record.upgrade_points += new_lvl - prev_lvl

    record.processed_reward_ids = processed_claims[-200:]
    # Re-evaluate in case claimed XP unlocked Signal Ascendant (Level 5), granting only if claim-all
    evaluate_player_achievements(session, record, grant_xp=(achievement_id is None))
    saved = prog_repo.save(record)
    achievements_resp = get_player_achievements(session, profile_key=profile_key)

    return AchievementClaimResponseSchema(
        claimedAchievementIds=claimed_ids,
        xpGranted=xp_granted,
        newTotalXp=saved.total_xp,
        newLevel=saved.level,
        achievements=achievements_resp,
    )


def get_player_achievements(
    session: Session,
    profile_key: str,
    category: str | None = None,
) -> PlayerAchievementsResponseSchema:
    if category is not None and category not in VALID_ACHIEVEMENT_CATEGORIES:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="INVALID_ACHIEVEMENT_CATEGORY",
            message=f"Unknown achievement category '{category}'.",
        )

    prog_repo = ProgressionRepository(session)
    record = prog_repo.get_or_create(profile_key)
    evaluate_player_achievements(session, record)
    prog_repo.save(record)

    rows_map = AchievementRepository(session).get_player_achievements_map(profile_key)
    all_items = [_to_item_schema(spec, rows_map[spec.id]) for spec in ACHIEVEMENT_SPECS]
    filtered_items = (
        [item for item in all_items if item.category == category]
        if category is not None
        else all_items
    )

    unlocked_items = [item for item in all_items if item.unlocked]
    recent_unlocked = sorted(
        unlocked_items,
        key=lambda item: item.unlockedAt or "",
        reverse=True,
    )[:5]

    total_count = len(all_items)
    unlocked_count = len(unlocked_items)
    completion_pct = round((unlocked_count / total_count) * 100) if total_count > 0 else 0
    total_xp = sum(item.xpRewarded for item in all_items)

    return PlayerAchievementsResponseSchema(
        totalCount=total_count,
        unlockedCount=unlocked_count,
        completionPercent=completion_pct,
        totalAchievementXpEarned=total_xp,
        achievements=filtered_items,
        recentUnlocked=recent_unlocked,
    )
