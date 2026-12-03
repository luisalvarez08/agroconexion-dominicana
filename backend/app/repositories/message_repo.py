from typing import List, Optional

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.message import ChatMessage, NegotiationThread


class MessageRepository:
    @staticmethod
    def list_threads_for_user(
        db: Session, user_id: str, role: str
    ) -> List[NegotiationThread]:
        stmt = select(NegotiationThread).order_by(NegotiationThread.created_at.desc())
        if role != "admin":
            stmt = stmt.where(
                or_(
                    NegotiationThread.buyer_id == user_id,
                    NegotiationThread.producer_id == user_id,
                )
            )
        return list(db.scalars(stmt))

    @staticmethod
    def get_thread_by_id(
        db: Session, thread_id: str
    ) -> Optional[NegotiationThread]:
        return db.scalar(
            select(NegotiationThread).where(NegotiationThread.id == thread_id)
        )

    @staticmethod
    def find_thread_for_buyer_and_lot(
        db: Session, buyer_id: str, product_id: str
    ) -> Optional[NegotiationThread]:
        return db.scalar(
            select(NegotiationThread).where(
                NegotiationThread.buyer_id == buyer_id,
                NegotiationThread.product_id == product_id,
            )
        )

    @staticmethod
    def get_message_by_id(db: Session, message_id: str) -> Optional[ChatMessage]:
        return db.scalar(select(ChatMessage).where(ChatMessage.id == message_id))

    @staticmethod
    def save_thread(db: Session, thread: NegotiationThread) -> NegotiationThread:
        db.add(thread)
        db.commit()
        db.refresh(thread)
        return thread

    @staticmethod
    def save_message(db: Session, message: ChatMessage) -> ChatMessage:
        db.add(message)
        db.commit()
        db.refresh(message)
        return message
