"""add world environment and mission unlock columns to player_progressions

Revision ID: 20261212_0004
Revises: 20261212_0003
Create Date: 2026-12-12 20:42:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261212_0004"
down_revision: Union[str, Sequence[str], None] = "20261212_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "player_progressions",
        sa.Column(
            "current_environment_id",
            sa.String(length=48),
            nullable=False,
            server_default="neon_city",
        ),
    )
    op.add_column(
        "player_progressions",
        sa.Column(
            "unlocked_environment_ids",
            sa.JSON(),
            nullable=False,
            server_default='["neon_city"]',
        ),
    )
    op.add_column(
        "player_progressions",
        sa.Column(
            "unlocked_mission_ids",
            sa.JSON(),
            nullable=False,
            server_default='["mission-01-signal-breach"]',
        ),
    )
    op.add_column(
        "player_progressions",
        sa.Column("mission_results", sa.JSON(), nullable=False, server_default="{}"),
    )


def downgrade() -> None:
    op.drop_column("player_progressions", "mission_results")
    op.drop_column("player_progressions", "unlocked_mission_ids")
    op.drop_column("player_progressions", "unlocked_environment_ids")
    op.drop_column("player_progressions", "current_environment_id")
