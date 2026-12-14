from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models.security import MatchAuditRecord, ModerationActionLog, SecurityEvent
from app.models.user import User

logger = logging.getLogger("neon_veil.security.anticheat")

AUTO_RESTRICTION_THRESHOLD = 100
AUTO_RESTRICTION_WINDOW_MINUTES = 60
AUTO_RESTRICTION_DURATION_MINUTES = 15

SUSPICION_POINTS: dict[str, tuple[str, int]] = {
    "IMPOSSIBLE_MOVEMENT_SPEED": ("high", 35),
    "INVALID_TELEPORTATION": ("high", 40),
    "INVALID_HEALTH_STATE": ("high", 40),
    "DEAD_PLAYER_MOVEMENT": ("medium", 25),
    "INVALID_WEAPON_USAGE": ("high", 30),
    "ABNORMAL_DAMAGE_VALUE": ("high", 35),
    "REPEATED_INVALID_ATTACK": ("medium", 20),
    "DUPLICATE_REWARD_REQUEST": ("low", 15),
    "FORGED_MISSION_COMPLETION": ("high", 45),
    "MANIPULATED_LEADERBOARD_OR_RATING": ("critical", 50),
    "SUSPICIOUS_WEBSOCKET_FLOOD": ("medium", 25),
}


def parse_user_id_from_profile_key(profile_key: str) -> int | None:
    if not profile_key.startswith("user:"):
        return None
    try:
        return int(profile_key.split(":", 1)[1])
    except ValueError:
        return None


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def is_user_temporarily_restricted(user: User) -> tuple[bool, datetime | None]:
    until = _as_utc(user.restricted_until)
    if until is None:
        return False, None
    now = datetime.now(timezone.utc)
    if until > now:
        return True, until
    return False, None


def ensure_user_not_restricted(session: Session, profile_key: str) -> User | None:
    user_id = parse_user_id_from_profile_key(profile_key)
    if user_id is None:
        return None
    user = session.get(User, user_id)
    if user is None:
        return None
    if not user.is_active:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_DISABLED",
            message="Account access has been disabled.",
        )
    restricted, until = is_user_temporarily_restricted(user)
    if restricted and until is not None:
        raise AppError(
            status_code=status.HTTP_403_FORBIDDEN,
            code="ACCOUNT_RESTRICTED",
            message=f"Account is temporarily restricted until {until.isoformat()}.",
        )
    return user


def get_recent_suspicion_score(session: Session, profile_key: str) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=AUTO_RESTRICTION_WINDOW_MINUTES)
    stmt = select(func.coalesce(func.sum(SecurityEvent.suspicion_points), 0)).where(
        SecurityEvent.profile_key == profile_key,
        SecurityEvent.created_at >= cutoff,
    )
    return int(session.execute(stmt).scalar_one() or 0)


def record_security_event(
    session: Session,
    *,
    profile_key: str,
    event_type: str,
    details: dict[str, Any] | None = None,
    action_taken: str = "logged",
    severity_override: str | None = None,
    points_override: int | None = None,
    apply_auto_restriction: bool = True,
) -> SecurityEvent:
    """
    Persists a security/anti-cheat event and triggers a temporary cooldown (never a
    permanent ban on a single anomaly) when sliding-window suspicion points reach
    AUTO_RESTRICTION_THRESHOLD.
    """
    default_severity, default_points = SUSPICION_POINTS.get(event_type, ("medium", 20))
    severity = severity_override or default_severity
    points = default_points if points_override is None else max(0, points_override)
    user_id = parse_user_id_from_profile_key(profile_key)

    event = SecurityEvent(
        user_id=user_id,
        profile_key=profile_key,
        event_type=event_type,
        severity=severity,
        suspicion_points=points,
        action_taken=action_taken,
        details=details or {},
    )
    session.add(event)
    session.flush()

    logger.warning(
        "SecurityEvent profile=%s type=%s severity=%s points=%d action=%s",
        profile_key,
        event_type,
        severity,
        points,
        action_taken,
    )

    if apply_auto_restriction and user_id is not None:
        score = get_recent_suspicion_score(session, profile_key)
        if score >= AUTO_RESTRICTION_THRESHOLD:
            user = session.get(User, user_id)
            if user is not None and user.role != "admin":
                restricted, _ = is_user_temporarily_restricted(user)
                if not restricted:
                    user.restricted_until = datetime.now(timezone.utc) + timedelta(
                        minutes=AUTO_RESTRICTION_DURATION_MINUTES
                    )
                    user.restriction_reason = (
                        f"Automated anti-cheat cooldown ({event_type}, score {score})"
                    )
                    event.action_taken = "temp_restricted"
                    session.add(user)

    session.commit()
    session.refresh(event)
    return event


def record_match_audit(
    session: Session,
    *,
    session_id: str,
    room_id: str,
    mission_id: str,
    environment_id: str,
    match_status: str,
    total_team_eliminations: int,
    boss_defeated_id: str | None,
    flags_count: int,
    participant_summary: list[dict[str, Any]],
    security_flags: list[dict[str, Any]] | None = None,
) -> MatchAuditRecord:
    """Persists a server-verified match audit record and flushes in-match WS anomaly flags."""
    existing = session.execute(
        select(MatchAuditRecord).where(MatchAuditRecord.session_id == session_id)
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    verified = match_status == "completed" and flags_count < 5
    audit = MatchAuditRecord(
        session_id=session_id,
        room_id=room_id,
        mission_id=mission_id,
        environment_id=environment_id,
        status=match_status,
        verified=verified,
        total_team_eliminations=total_team_eliminations,
        boss_defeated_id=boss_defeated_id,
        flags_count=flags_count,
        participant_summary=participant_summary,
    )
    session.add(audit)

    for flag in (security_flags or [])[:50]:
        pid = str(flag.get("playerId", "unknown"))
        etype = str(flag.get("eventType", "SUSPICIOUS_GAMEPLAY"))
        default_sev, default_pts = SUSPICION_POINTS.get(etype, ("medium", 20))
        session.add(
            SecurityEvent(
                user_id=parse_user_id_from_profile_key(pid),
                profile_key=pid,
                event_type=etype,
                severity=str(flag.get("severity", default_sev)),
                suspicion_points=default_pts,
                action_taken="flagged_in_match",
                details={**(flag.get("details") or {}), "sessionId": session_id},
            )
        )

    session.commit()
    session.refresh(audit)
    return audit


def apply_manual_restriction(
    session: Session,
    *,
    admin_user: User,
    target_user_id: int,
    duration_minutes: int,
    reason: str,
) -> tuple[User, ModerationActionLog]:
    target = session.get(User, target_user_id)
    if target is None:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="TARGET_USER_NOT_FOUND",
            message="Target player account was not found.",
        )
    if target.id == admin_user.id:
        raise AppError(
            status_code=status.HTTP_400_BAD_REQUEST,
            code="CANNOT_RESTRICT_SELF",
            message="Administrators cannot restrict their own account.",
        )

    until = datetime.now(timezone.utc) + timedelta(minutes=duration_minutes)
    target.restricted_until = until
    target.restriction_reason = reason.strip()[:255]
    session.add(target)

    log = ModerationActionLog(
        admin_user_id=admin_user.id,
        admin_username=admin_user.username,
        target_user_id=target.id,
        action_type="temp_restrict",
        reason=target.restriction_reason,
        duration_minutes=duration_minutes,
    )
    session.add(log)
    session.commit()
    session.refresh(target)
    session.refresh(log)
    return target, log


def lift_manual_restriction(
    session: Session,
    *,
    admin_user: User,
    target_user_id: int,
    reason: str,
) -> tuple[User, ModerationActionLog]:
    target = session.get(User, target_user_id)
    if target is None:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="TARGET_USER_NOT_FOUND",
            message="Target player account was not found.",
        )

    target.restricted_until = None
    target.restriction_reason = None
    session.add(target)

    log = ModerationActionLog(
        admin_user_id=admin_user.id,
        admin_username=admin_user.username,
        target_user_id=target.id,
        action_type="lift_restriction",
        reason=reason.strip()[:255],
        duration_minutes=None,
    )
    session.add(log)
    session.commit()
    session.refresh(target)
    session.refresh(log)
    return target, log
