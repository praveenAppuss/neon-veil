from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db, require_admin_user
from app.core.exceptions import AppError
from app.core.rate_limit import enforce_rate_limit
from app.models.security import MatchAuditRecord, ModerationActionLog, SecurityEvent
from app.models.user import User
from app.schemas.ranking import (
    AdminSecurityOverviewResponseSchema,
    MatchAuditSummarySchema,
    ModerationActionItemSchema,
    ModerationLiftRequestSchema,
    ModerationRestrictRequestSchema,
    PlayerSecuritySummarySchema,
    RestrictedAccountSummarySchema,
    SecurityEventItemSchema,
)
from app.services.anti_cheat_service import (
    apply_manual_restriction,
    get_recent_suspicion_score,
    is_user_temporarily_restricted,
    lift_manual_restriction,
)

router = APIRouter(prefix="/admin", tags=["admin-moderation"])


def _to_security_event_schema(ev: SecurityEvent) -> SecurityEventItemSchema:
    return SecurityEventItemSchema(
        id=ev.id,
        userId=ev.user_id,
        profileKey=ev.profile_key,
        eventType=ev.event_type,
        severity=ev.severity,
        suspicionPoints=ev.suspicion_points,
        actionTaken=ev.action_taken,
        details=dict(ev.details or {}),
        createdAt=ev.created_at.isoformat() if ev.created_at else "",
    )


def _to_moderation_action_schema(log: ModerationActionLog) -> ModerationActionItemSchema:
    return ModerationActionItemSchema(
        id=log.id,
        adminUserId=log.admin_user_id,
        adminUsername=log.admin_username,
        targetUserId=log.target_user_id,
        actionType=log.action_type,
        reason=log.reason,
        durationMinutes=log.duration_minutes,
        createdAt=log.created_at.isoformat() if log.created_at else "",
    )


def _to_restricted_account_schema(
    session: Session,
    user: User,
) -> RestrictedAccountSummarySchema:
    restricted, until = is_user_temporarily_restricted(user)
    score = get_recent_suspicion_score(session, f"user:{user.id}")
    return RestrictedAccountSummarySchema(
        userId=user.id,
        username=user.username,
        role=user.role,
        restrictedUntil=until.isoformat() if restricted and until is not None else None,
        restrictionReason=user.restriction_reason if restricted else None,
        recentSuspicionScore=score,
    )


@router.get(
    "/security/overview",
    response_model=AdminSecurityOverviewResponseSchema,
    summary="Inspect anti-cheat incidents, match audits, and moderation history (Admin only)",
)
def read_security_overview(
    _: None = Depends(enforce_rate_limit),
    __: User = Depends(require_admin_user),
    db: Session = Depends(get_db),
) -> AdminSecurityOverviewResponseSchema:
    total_events = int(
        db.execute(select(func.count(SecurityEvent.id))).scalar_one() or 0
    )
    flagged_matches = int(
        db.execute(
            select(func.count(MatchAuditRecord.id)).where(MatchAuditRecord.flags_count > 0)
        ).scalar_one()
        or 0
    )

    events = (
        db.execute(select(SecurityEvent).order_by(desc(SecurityEvent.id)).limit(40))
        .scalars()
        .all()
    )
    audits = (
        db.execute(select(MatchAuditRecord).order_by(desc(MatchAuditRecord.id)).limit(25))
        .scalars()
        .all()
    )
    actions = (
        db.execute(select(ModerationActionLog).order_by(desc(ModerationActionLog.id)).limit(25))
        .scalars()
        .all()
    )

    candidate_users = (
        db.execute(
            select(User)
            .where(User.restricted_until.is_not(None))
            .order_by(desc(User.restricted_until))
            .limit(40)
        )
        .scalars()
        .all()
    )
    restricted_summaries = [
        summary
        for user in candidate_users
        if (summary := _to_restricted_account_schema(db, user)).restrictedUntil is not None
    ]

    return AdminSecurityOverviewResponseSchema(
        totalSecurityEvents=total_events,
        flaggedMatchesCount=flagged_matches,
        restrictedAccountsCount=len(restricted_summaries),
        securityEvents=[_to_security_event_schema(ev) for ev in events],
        restrictedAccounts=restricted_summaries,
        matchAudits=[
            MatchAuditSummarySchema(
                sessionId=a.session_id,
                roomId=a.room_id,
                missionId=a.mission_id,
                environmentId=a.environment_id,
                status=a.status,
                verified=bool(a.verified),
                totalTeamEliminations=a.total_team_eliminations,
                bossDefeatedId=a.boss_defeated_id,
                flagsCount=a.flags_count,
                createdAt=a.created_at.isoformat() if a.created_at else "",
            )
            for a in audits
        ],
        moderationActions=[_to_moderation_action_schema(log) for log in actions],
    )


@router.get(
    "/security/players/{user_id}",
    response_model=PlayerSecuritySummarySchema,
    summary="Inspect security history and restriction status for a player (Admin only)",
)
def read_player_security_history(
    user_id: int,
    _: None = Depends(enforce_rate_limit),
    __: User = Depends(require_admin_user),
    db: Session = Depends(get_db),
) -> PlayerSecuritySummarySchema:
    target = db.get(User, user_id)
    if target is None:
        raise AppError(
            status_code=status.HTTP_404_NOT_FOUND,
            code="TARGET_USER_NOT_FOUND",
            message="Target player account was not found.",
        )

    events = (
        db.execute(
            select(SecurityEvent)
            .where(SecurityEvent.profile_key == f"user:{user_id}")
            .order_by(desc(SecurityEvent.id))
            .limit(30)
        )
        .scalars()
        .all()
    )
    actions = (
        db.execute(
            select(ModerationActionLog)
            .where(ModerationActionLog.target_user_id == user_id)
            .order_by(desc(ModerationActionLog.id))
            .limit(20)
        )
        .scalars()
        .all()
    )
    return PlayerSecuritySummarySchema(
        account=_to_restricted_account_schema(db, target),
        recentEvents=[_to_security_event_schema(ev) for ev in events],
        moderationActions=[_to_moderation_action_schema(log) for log in actions],
    )


@router.post(
    "/moderation/restrict",
    response_model=RestrictedAccountSummarySchema,
    summary="Apply a temporary restriction to an account (Admin only)",
)
def restrict_player_endpoint(
    payload: ModerationRestrictRequestSchema,
    _: None = Depends(enforce_rate_limit),
    admin_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db),
) -> RestrictedAccountSummarySchema:
    target, _ = apply_manual_restriction(
        db,
        admin_user=admin_user,
        target_user_id=payload.target_user_id,
        duration_minutes=payload.duration_minutes,
        reason=payload.reason,
    )
    return _to_restricted_account_schema(db, target)


@router.post(
    "/moderation/lift",
    response_model=RestrictedAccountSummarySchema,
    summary="Lift a temporary restriction from an account (Admin only)",
)
def lift_player_restriction_endpoint(
    payload: ModerationLiftRequestSchema,
    _: None = Depends(enforce_rate_limit),
    admin_user: User = Depends(require_admin_user),
    db: Session = Depends(get_db),
) -> RestrictedAccountSummarySchema:
    target, _ = lift_manual_restriction(
        db,
        admin_user=admin_user,
        target_user_id=payload.target_user_id,
        reason=payload.reason,
    )
    return _to_restricted_account_schema(db, target)
