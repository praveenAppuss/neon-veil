"""ORM model registry for SQLAlchemy and Alembic autogenerate."""

from app.db.base import Base, TimestampMixin

__all__ = ["Base", "TimestampMixin"]
