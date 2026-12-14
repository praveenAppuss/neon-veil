"""add achievement tables, summary counts, and leaderboard indexes

Revision ID: 20261214_0006
Revises: 20261212_0005
Create Date: 2026-12-14 10:36:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261214_0006"
down_revision: Union[str, Sequence[str], None] = "20261212_0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "achievement_definitions",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("title", sa.String(length=96), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("rarity", sa.String(length=24), nullable=False),
        sa.Column("target_value", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("xp_reward", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("condition_label", sa.String(length=128), nullable=False),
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
    op.create_index(
        "ix_achievement_definitions_category",
        "achievement_definitions",
        ["category"],
    )

    op.create_table(
        "player_achievements",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("profile_key", sa.String(length=64), nullable=False),
        sa.Column("achievement_id", sa.String(length=64), nullable=False),
        sa.Column("category", sa.String(length=32), nullable=False),
        sa.Column("rarity", sa.String(length=24), nullable=False),
        sa.Column("progress_value", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("target_value", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("is_unlocked", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("unlocked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("xp_rewarded", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("reward_granted", sa.Boolean(), nullable=False, server_default=sa.false()),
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
        sa.UniqueConstraint(
            "profile_key",
            "achievement_id",
            name="uq_player_achievement_profile_id",
        ),
    )
    op.create_index("ix_player_achievements_profile_key", "player_achievements", ["profile_key"])
    op.create_index("ix_player_achievements_achievement_id", "player_achievements", ["achievement_id"])
    op.create_index("ix_player_achievements_category", "player_achievements", ["category"])
    op.create_index("ix_player_achievements_is_unlocked", "player_achievements", ["is_unlocked"])

    op.add_column(
        "player_progressions",
        sa.Column("bosses_defeated_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("unlocked_achievement_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("multiplayer_victories", sa.Integer(), nullable=False, server_default="0"),
    )

    op.create_index("ix_player_progressions_total_xp", "player_progressions", ["total_xp"])
    op.create_index("ix_player_progressions_level", "player_progressions", ["level"])
    op.create_index(
        "ix_player_progressions_missions_completed",
        "player_progressions",
        ["missions_completed_count"],
    )
    op.create_index(
        "ix_player_progressions_bosses_defeated",
        "player_progressions",
        ["bosses_defeated_count"],
    )
    op.create_index(
        "ix_player_progressions_unlocked_achievements",
        "player_progressions",
        ["unlocked_achievement_count"],
    )
    op.create_index(
        "ix_player_progressions_multiplayer_victories",
        "player_progressions",
        ["multiplayer_victories"],
    )


def downgrade() -> None:
    op.drop_index("ix_player_progressions_multiplayer_victories", table_name="player_progressions")
    op.drop_index("ix_player_progressions_unlocked_achievements", table_name="player_progressions")
    op.drop_index("ix_player_progressions_bosses_defeated", table_name="player_progressions")
    op.drop_index("ix_player_progressions_missions_completed", table_name="player_progressions")
    op.drop_index("ix_player_progressions_level", table_name="player_progressions")
    op.drop_index("ix_player_progressions_total_xp", table_name="player_progressions")

    op.drop_column("player_progressions", "multiplayer_victories")
    op.drop_column("player_progressions", "unlocked_achievement_count")
    op.drop_column("player_progressions", "bosses_defeated_count")

    op.drop_index("ix_player_achievements_is_unlocked", table_name="player_achievements")
    op.drop_index("ix_player_achievements_category", table_name="player_achievements")
    op.drop_index("ix_player_achievements_achievement_id", table_name="player_achievements")
    op.drop_index("ix_player_achievements_profile_key", table_name="player_achievements")
    op.drop_table("player_achievements")

    op.drop_index("ix_achievement_definitions_category", table_name="achievement_definitions")
    op.drop_table("achievement_definitions")
