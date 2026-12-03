from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.repositories.notification_repo import NotificationRepository
from app.schemas.notification import NotificationOut
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["Notificaciones"])


@router.get(
    "/",
    response_model=List[NotificationOut],
    summary="Listar notificaciones del usuario autenticado",
)
def list_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[NotificationOut]:
    return NotificationService.list_for_user(db, current_user.id)


@router.patch(
    "/{notification_id}/read",
    response_model=NotificationOut,
    summary="Marcar notificación como leída",
)
def mark_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NotificationOut:
    notif = NotificationRepository.get_by_id(db, notification_id)
    if not notif or (notif.user_id != current_user.id and current_user.role != "admin"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notificación no encontrada.",
        )
    notif.is_read = True
    NotificationRepository.save(db, notif)
    return NotificationService.to_schema(notif)


@router.post(
    "/read-all",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Marcar todas las notificaciones como leídas",
)
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    NotificationRepository.mark_all_read(db, current_user.id)
