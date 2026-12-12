from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.user import User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    """Data access layer for registered player accounts."""

    def __init__(self, session: Session) -> None:
        super().__init__(session, User)

    def get_by_username_or_email(self, identifier: str) -> User | None:
        stmt = select(User).where(or_(User.username == identifier, User.email == identifier))
        return self.session.execute(stmt).scalar_one_or_none()

    def exists_username_or_email(self, username: str, email: str) -> User | None:
        stmt = select(User).where(or_(User.username == username, User.email == email))
        return self.session.execute(stmt).scalar_one_or_none()

    def create(self, username: str, email: str, hashed_password: str) -> User:
        user = User(
            username=username,
            email=email,
            hashed_password=hashed_password,
            is_active=True,
        )
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user
