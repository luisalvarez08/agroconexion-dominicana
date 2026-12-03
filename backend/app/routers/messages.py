from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.message import (
    CreateMessageRequest,
    CreateThreadRequest,
    NegotiationThreadOut,
    OfferDecisionRequest,
)
from app.services.message_service import MessageService

router = APIRouter(prefix="/messages", tags=["Mensajería y Ofertas"])


@router.get(
    "/threads",
    response_model=List[NegotiationThreadOut],
    summary="Listar hilos de negociación del usuario",
)
def list_threads(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[NegotiationThreadOut]:
    return MessageService.list_threads(db, current_user)


@router.post(
    "/threads",
    response_model=NegotiationThreadOut,
    status_code=status.HTTP_201_CREATED,
    summary="Abrir o iniciar conversación con productor",
)
def open_or_create_thread(
    payload: CreateThreadRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NegotiationThreadOut:
    return MessageService.open_or_create_thread(db, current_user, payload)


@router.post(
    "/threads/{thread_id}/messages",
    response_model=NegotiationThreadOut,
    status_code=status.HTTP_201_CREATED,
    summary="Enviar mensaje o contraoferta",
)
def send_message(
    thread_id: str,
    payload: CreateMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NegotiationThreadOut:
    return MessageService.send_message(db, current_user, thread_id, payload)


@router.patch(
    "/threads/{thread_id}/read",
    response_model=NegotiationThreadOut,
    summary="Marcar hilo como leído",
)
def mark_thread_read(
    thread_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NegotiationThreadOut:
    return MessageService.mark_thread_read(db, current_user, thread_id)


@router.patch(
    "/messages/{message_id}/offer",
    response_model=NegotiationThreadOut,
    summary="Aceptar o rechazar una oferta directa",
)
def respond_offer(
    message_id: str,
    payload: OfferDecisionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> NegotiationThreadOut:
    return MessageService.respond_offer(
        db, current_user, message_id, payload.decision
    )
