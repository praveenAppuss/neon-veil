"""create player_progressions table

Revision ID: 20261212_0001
Revises:
Create Date: 2026-12-12 10:25:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261212_0001"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "player_progressions",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("profile_key", sa.String(length=64), nullable=False),
        sa.Column("total_xp", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("level", sa.Integer(), nullable=False, server_default="1"),
        sa.Column(
            "current_mission_id",
            sa.String(length=96),
            nullable=False,
            server_default="mission-01-signal-breach",
        ),
        sa.Column("completed_mission_ids", sa.JSON(), nullable=False),
        sa.Column("missions_completed_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_eliminations", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_player_progressions_profile_key"),
        "player_progressions",
        ["profile_key"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_player_progressions_profile_key"), table_name="player_progressions")
    op.drop_table("player_progressions")
