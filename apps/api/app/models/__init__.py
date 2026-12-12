"""ORM model registry for SQLAlchemy and Alembic autogenerate."""

from app.db.base import Base, TimestampMixin
from app.models.progression import PlayerProgression

__all__ = ["Base", "PlayerProgression", "TimestampMixin"]
