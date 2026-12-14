"""add defeated_boss_ids column to player_progressions

Revision ID: 20261212_0005
Revises: 20261212_0004
Create Date: 2026-12-12 21:15:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261212_0005"
down_revision: Union[str, Sequence[str], None] = "20261212_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "player_progressions",
        sa.Column("defeated_boss_ids", sa.JSON(), nullable=False, server_default="[]"),
    )


def downgrade() -> None:
    op.drop_column("player_progressions", "defeated_boss_ids")
