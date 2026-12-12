"""add users table and skill upgrade columns to player_progressions

Revision ID: 20261212_0002
Revises: 20261212_0001
Create Date: 2026-12-12 10:40:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261212_0002"
down_revision: Union[str, Sequence[str], None] = "20261212_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("username", sa.String(length=48), nullable=False),
        sa.Column("email", sa.String(length=160), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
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
    op.create_index(op.f("ix_users_username"), "users", ["username"], unique=True)
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)

    op.add_column(
        "player_progressions",
        sa.Column("upgrade_points", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("skill_levels", sa.JSON(), nullable=False, server_default="{}"),
    )
    op.add_column(
        "player_progressions",
        sa.Column("processed_reward_ids", sa.JSON(), nullable=False, server_default="[]"),
    )


def downgrade() -> None:
    op.drop_column("player_progressions", "processed_reward_ids")
    op.drop_column("player_progressions", "skill_levels")
    op.drop_column("player_progressions", "upgrade_points")
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_index(op.f("ix_users_username"), table_name="users")
    op.drop_table("users")
