from __future__ import annotations

from typing import Any

from sqlalchemy import JSON, Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class SecurityEvent(Base, TimestampMixin):
    """Persistent anti-cheat & security audit record."""

    __tablename__ = "security_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(Integer, index=True, nullable=True)
    profile_key: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    event_type: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    severity: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    suspicion_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    action_taken: Mapped[str] = mapped_column(String(32), default="logged", nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)


class ModerationActionLog(Base, TimestampMixin):
    """Audit trail of administrator security & restriction actions."""

    __tablename__ = "moderation_action_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    admin_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    admin_username: Mapped[str] = mapped_column(String(48), nullable=False)
    target_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    action_type: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    reason: Mapped[str] = mapped_column(String(255), nullable=False)
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)


class MatchAuditRecord(Base, TimestampMixin):
    """Server-authoritative audit record of completed or flagged co-op matches."""

    __tablename__ = "match_audit_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    room_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    mission_id: Mapped[str] = mapped_column(String(96), index=True, nullable=False)
    environment_id: Mapped[str] = mapped_column(String(48), nullable=False)
    status: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    total_team_eliminations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    boss_defeated_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    flags_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    participant_summary: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
