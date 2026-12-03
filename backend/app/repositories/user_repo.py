from typing import List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    @staticmethod
    def get_by_id(db: Session, user_id: str) -> Optional[User]:
        return db.scalar(select(User).where(User.id == user_id))

    @staticmethod
    def get_by_email(db: Session, email: str) -> Optional[User]:
        return db.scalar(select(User).where(User.email == email.lower().strip()))

    @staticmethod
    def list_all(db: Session) -> List[User]:
        return list(db.scalars(select(User).order_by(User.created_at.desc())))

    @staticmethod
    def count_users(db: Session) -> int:
        return db.scalar(select(func.count(User.id))) or 0

    @staticmethod
    def count_verified_producers(db: Session) -> int:
        return (
            db.scalar(
                select(func.count(User.id)).where(
                    User.role == "productor", User.verified.is_(True)
                )
            )
            or 0
        )

    @staticmethod
    def save(db: Session, user: User) -> User:
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
