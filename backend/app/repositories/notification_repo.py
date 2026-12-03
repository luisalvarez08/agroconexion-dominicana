from typing import List, Optional

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.notification import Notification


class NotificationRepository:
    @staticmethod
    def list_for_user(db: Session, user_id: str) -> List[Notification]:
        return list(
            db.scalars(
                select(Notification)
                .where(Notification.user_id == user_id)
                .order_by(Notification.created_at.desc())
                .limit(50)
            )
        )

    @staticmethod
    def get_by_id(db: Session, notification_id: str) -> Optional[Notification]:
        return db.scalar(select(Notification).where(Notification.id == notification_id))

    @staticmethod
    def save(db: Session, notification: Notification) -> Notification:
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification

    @staticmethod
    def mark_all_read(db: Session, user_id: str) -> None:
        db.execute(
            update(Notification)
            .where(Notification.user_id == user_id, Notification.is_read.is_(False))
            .values(is_read=True)
        )
        db.commit()
