from typing import List

from sqlalchemy.orm import Session

from app.models.notification import Notification
from app.repositories.notification_repo import NotificationRepository
from app.schemas.notification import NotificationOut


class NotificationService:
    @staticmethod
    def to_schema(item: Notification) -> NotificationOut:
        return NotificationOut(
            id=item.id,
            title=item.title,
            body=item.body,
            category=item.category,  # type: ignore[arg-type]
            isRead=item.is_read,
            relatedId=item.related_id,
            createdAt=item.created_at.isoformat(),
        )

    @staticmethod
    def create(
        db: Session,
        user_id: str,
        title: str,
        body: str,
        category: str = "sistema",
        related_id: str | None = None,
    ) -> Notification:
        notif = Notification(
            user_id=user_id,
            title=title,
            body=body,
            category=category,
            related_id=related_id,
            is_read=False,
        )
        return NotificationRepository.save(db, notif)

    @staticmethod
    def list_for_user(db: Session, user_id: str) -> List[NotificationOut]:
        items = NotificationRepository.list_for_user(db, user_id)
        return [NotificationService.to_schema(item) for item in items]
