"""add weapon inventory and upgrade columns to player_progressions

Revision ID: 20261212_0003
Revises: 20261212_0002
Create Date: 2026-12-12 11:20:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261212_0003"
down_revision: Union[str, Sequence[str], None] = "20261212_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "player_progressions",
        sa.Column("weapon_credits", sa.Integer(), nullable=False, server_default="100"),
    )
    op.add_column(
        "player_progressions",
        sa.Column(
            "owned_weapon_ids",
            sa.JSON(),
            nullable=False,
            server_default='["pistol", "assault_rifle", "energy_weapon"]',
        ),
    )
    op.add_column(
        "player_progressions",
        sa.Column(
            "equipped_loadout",
            sa.JSON(),
            nullable=False,
            server_default='["pistol", "assault_rifle", "energy_weapon"]',
        ),
    )
    op.add_column(
        "player_progressions",
        sa.Column("weapon_upgrades", sa.JSON(), nullable=False, server_default="{}"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("weapon_unlock_history", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("processed_upgrade_tx_ids", sa.JSON(), nullable=False, server_default="[]"),
    )


def downgrade() -> None:
    op.drop_column("player_progressions", "processed_upgrade_tx_ids")
    op.drop_column("player_progressions", "weapon_unlock_history")
    op.drop_column("player_progressions", "weapon_upgrades")
    op.drop_column("player_progressions", "equipped_loadout")
    op.drop_column("player_progressions", "owned_weapon_ids")
    op.drop_column("player_progressions", "weapon_credits")
