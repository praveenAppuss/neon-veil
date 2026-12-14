"""add user security roles, anti-cheat audit logs, and competitive ranked season tables

Revision ID: 20261214_0007
Revises: 20261214_0006
Create Date: 2026-12-14 21:05:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261214_0007"
down_revision: Union[str, Sequence[str], None] = "20261214_0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column("role", sa.String(length=24), nullable=False, server_default="player"),
    )
    op.add_column(
        "users",
        sa.Column("restricted_until", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("restriction_reason", sa.String(length=255), nullable=True),
    )
    op.create_index("ix_users_role", "users", ["role"])

    op.create_table(
        "security_events",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("profile_key", sa.String(length=64), nullable=False),
        sa.Column("event_type", sa.String(length=64), nullable=False),
        sa.Column("severity", sa.String(length=16), nullable=False),
        sa.Column("suspicion_points", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("action_taken", sa.String(length=32), nullable=False, server_default="logged"),
        sa.Column("details", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_security_events_user_id", "security_events", ["user_id"])
    op.create_index("ix_security_events_profile_key", "security_events", ["profile_key"])
    op.create_index("ix_security_events_event_type", "security_events", ["event_type"])
    op.create_index("ix_security_events_severity", "security_events", ["severity"])

    op.create_table(
        "moderation_action_logs",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("admin_user_id", sa.Integer(), nullable=False),
        sa.Column("admin_username", sa.String(length=48), nullable=False),
        sa.Column("target_user_id", sa.Integer(), nullable=False),
        sa.Column("action_type", sa.String(length=32), nullable=False),
        sa.Column("reason", sa.String(length=255), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_moderation_action_logs_admin", "moderation_action_logs", ["admin_user_id"])
    op.create_index("ix_moderation_action_logs_target", "moderation_action_logs", ["target_user_id"])
    op.create_index("ix_moderation_action_logs_type", "moderation_action_logs", ["action_type"])

    op.create_table(
        "match_audit_records",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("session_id", sa.String(length=64), nullable=False),
        sa.Column("room_id", sa.String(length=64), nullable=False),
        sa.Column("mission_id", sa.String(length=96), nullable=False),
        sa.Column("environment_id", sa.String(length=48), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("verified", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("total_team_eliminations", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("boss_defeated_id", sa.String(length=64), nullable=True),
        sa.Column("flags_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("participant_summary", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_match_audit_records_session_id", "match_audit_records", ["session_id"], unique=True)
    op.create_index("ix_match_audit_records_room_id", "match_audit_records", ["room_id"])
    op.create_index("ix_match_audit_records_mission_id", "match_audit_records", ["mission_id"])
    op.create_index("ix_match_audit_records_status", "match_audit_records", ["status"])

    op.create_table(
        "ranked_seasons",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("season_number", sa.Integer(), nullable=False, unique=True),
        sa.Column("code", sa.String(length=48), nullable=False, unique=True),
        sa.Column("title", sa.String(length=96), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("base_rating", sa.Integer(), nullable=False, server_default="1000"),
        sa.Column("rating_floor", sa.Integer(), nullable=False, server_default="400"),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
    )
    op.create_index("ix_ranked_seasons_is_active", "ranked_seasons", ["is_active"])

    op.create_table(
        "player_competitive_profiles",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("season_id", sa.Integer(), sa.ForeignKey("ranked_seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("profile_key", sa.String(length=64), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False, server_default="1000"),
        sa.Column("peak_rating", sa.Integer(), nullable=False, server_default="1000"),
        sa.Column("wins", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("losses", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("matches_played", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("win_streak", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("tier", sa.String(length=32), nullable=False, server_default="silver"),
        sa.Column("last_rating_delta", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("season_id", "user_id", name="uq_competitive_season_user"),
    )
    op.create_index("ix_comp_profiles_rating", "player_competitive_profiles", ["rating"])
    op.create_index("ix_comp_profiles_tier", "player_competitive_profiles", ["tier"])

    op.create_table(
        "ranked_match_results",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("season_id", sa.Integer(), sa.ForeignKey("ranked_seasons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("session_id", sa.String(length=64), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("profile_key", sa.String(length=64), nullable=False),
        sa.Column("mission_id", sa.String(length=96), nullable=False),
        sa.Column("outcome", sa.String(length=16), nullable=False),
        sa.Column("rating_before", sa.Integer(), nullable=False),
        sa.Column("rating_after", sa.Integer(), nullable=False),
        sa.Column("rating_delta", sa.Integer(), nullable=False),
        sa.Column("tier_after", sa.String(length=32), nullable=False),
        sa.Column("damage_dealt", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("eliminations", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("verified_by_server", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint("session_id", "user_id", name="uq_ranked_match_session_user"),
    )
    op.create_index("ix_ranked_match_results_session", "ranked_match_results", ["session_id"])
    op.create_index("ix_ranked_match_results_user", "ranked_match_results", ["user_id"])


def downgrade() -> None:
    op.drop_table("ranked_match_results")
    op.drop_table("player_competitive_profiles")
    op.drop_table("ranked_seasons")
    op.drop_table("match_audit_records")
    op.drop_table("moderation_action_logs")
    op.drop_table("security_events")
    op.drop_index("ix_users_role", table_name="users")
    op.drop_column("users", "restriction_reason")
    op.drop_column("users", "restricted_until")
    op.drop_column("users", "role")
