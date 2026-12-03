import random
from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.message import ChatMessage, NegotiationThread
from app.models.order import Order, OrderItem
from app.models.user import User
from app.repositories.message_repo import MessageRepository
from app.repositories.product_repo import ProductRepository
from app.schemas.message import (
    ChatMessageOut,
    CreateMessageRequest,
    CreateThreadRequest,
    NegotiationThreadOut,
    OfferPayloadSchema,
)
from app.services.notification_service import NotificationService


class MessageService:
    @staticmethod
    def msg_to_schema(msg: ChatMessage) -> ChatMessageOut:
        offer_out = None
        if msg.proposed_price_rd is not None and msg.offer_quantity is not None:
            offer_out = OfferPayloadSchema(
                proposedPriceRD=msg.proposed_price_rd,
                quantity=msg.offer_quantity,
                unit=msg.offer_unit or "",
                offerStatus=(msg.offer_status or "pendiente"),  # type: ignore[arg-type]
            )
        return ChatMessageOut(
            id=msg.id,
            sender=msg.sender_role,  # type: ignore[arg-type]
            text=msg.text,
            timestamp=msg.timestamp_label,
            offer=offer_out,
        )

    @staticmethod
    def thread_to_schema(thread: NegotiationThread) -> NegotiationThreadOut:
        return NegotiationThreadOut(
            id=thread.id,
            lotId=thread.product_id or "",
            lotName=thread.lot_name,
            lotImageUrl=thread.lot_image_url,
            listPriceRD=thread.list_price_rd,
            unit=thread.unit,
            producerName=thread.producer_name,
            province=thread.province,
            verified=thread.verified,
            unreadCount=thread.unread_count,
            messages=[MessageService.msg_to_schema(m) for m in thread.messages],
        )

    @staticmethod
    def list_threads(db: Session, current_user: User) -> List[NegotiationThreadOut]:
        threads = MessageRepository.list_threads_for_user(
            db, current_user.id, current_user.role
        )
        return [MessageService.thread_to_schema(t) for t in threads]

    @staticmethod
    def open_or_create_thread(
        db: Session, current_user: User, payload: CreateThreadRequest
    ) -> NegotiationThreadOut:
        lot = ProductRepository.get_by_id(db, payload.lot_id)
        if not lot:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Lote no encontrado."
            )

        thread = MessageRepository.find_thread_for_buyer_and_lot(
            db, current_user.id, lot.id
        )
        if not thread:
            thread = NegotiationThread(
                product_id=lot.id,
                buyer_id=current_user.id,
                producer_id=lot.producer_id,
                lot_name=lot.name,
                lot_image_url=lot.image_url,
                list_price_rd=lot.price_rd,
                unit=lot.unit,
                producer_name=lot.producer_name,
                province=lot.province,
                verified=lot.verified,
                unread_count=0,
            )
            thread.messages.append(
                ChatMessage(
                    sender_id=lot.producer_id,
                    sender_role="productor",
                    text=(
                        f"Hola, soy {lot.producer_name} ({lot.cooperative_name}). "
                        f"Tengo {lot.available_qty} {lot.unit} disponibles de {lot.name}. "
                        "¿En qué volumen estás interesado?"
                    ),
                    timestamp_label="Ahora",
                )
            )
            MessageRepository.save_thread(db, thread)

        if payload.initial_text or payload.offer:
            msg = ChatMessage(
                thread_id=thread.id,
                sender_id=current_user.id,
                sender_role="yo",
                text=(payload.initial_text or "Te propongo esta oferta directa:").strip(),
                timestamp_label="Ahora",
                proposed_price_rd=payload.offer.proposed_price_rd if payload.offer else None,
                offer_quantity=payload.offer.quantity if payload.offer else None,
                offer_unit=lot.unit if payload.offer else None,
                offer_status="pendiente" if payload.offer else None,
            )
            MessageRepository.save_message(db, msg)
            db.refresh(thread)

        return MessageService.thread_to_schema(thread)

    @staticmethod
    def _ensure_participant(thread: NegotiationThread, user: User) -> None:
        if user.role == "admin":
            return
        if thread.buyer_id != user.id and thread.producer_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes acceso a esta conversación.",
            )

    @staticmethod
    def send_message(
        db: Session,
        current_user: User,
        thread_id: str,
        payload: CreateMessageRequest,
    ) -> NegotiationThreadOut:
        thread = MessageRepository.get_thread_by_id(db, thread_id)
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversación no encontrada.",
            )
        MessageService._ensure_participant(thread, current_user)

        sender_role = (
            "productor" if thread.producer_id == current_user.id else "yo"
        )
        msg = ChatMessage(
            thread_id=thread.id,
            sender_id=current_user.id,
            sender_role=sender_role,
            text=payload.text.strip(),
            timestamp_label="Ahora",
            proposed_price_rd=payload.offer.proposed_price_rd if payload.offer else None,
            offer_quantity=payload.offer.quantity if payload.offer else None,
            offer_unit=thread.unit if payload.offer else None,
            offer_status="pendiente" if payload.offer else None,
        )
        MessageRepository.save_message(db, msg)

        recipient_id = (
            thread.buyer_id if sender_role == "productor" else thread.producer_id
        )
        if recipient_id and recipient_id != current_user.id:
            NotificationService.create(
                db,
                user_id=recipient_id,
                title=f"Nuevo mensaje sobre {thread.lot_name}",
                body=payload.text.strip()[:120],
                category="oferta" if payload.offer else "sistema",
                related_id=thread.id,
            )

        db.refresh(thread)
        return MessageService.thread_to_schema(thread)

    @staticmethod
    def mark_thread_read(
        db: Session, current_user: User, thread_id: str
    ) -> NegotiationThreadOut:
        thread = MessageRepository.get_thread_by_id(db, thread_id)
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversación no encontrada.",
            )
        MessageService._ensure_participant(thread, current_user)
        thread.unread_count = 0
        MessageRepository.save_thread(db, thread)
        return MessageService.thread_to_schema(thread)

    @staticmethod
    def respond_offer(
        db: Session,
        current_user: User,
        message_id: str,
        decision: str,
    ) -> NegotiationThreadOut:
        msg = MessageRepository.get_message_by_id(db, message_id)
        if not msg or msg.proposed_price_rd is None or msg.offer_quantity is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Oferta no encontrada.",
            )
        thread = MessageRepository.get_thread_by_id(db, msg.thread_id)
        if not thread:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversación no encontrada.",
            )
        MessageService._ensure_participant(thread, current_user)

        msg.offer_status = decision
        MessageRepository.save_message(db, msg)

        if decision == "aceptada":
            order_id = f"AC-{random.randint(2200, 9999)}"
            total = msg.proposed_price_rd * msg.offer_quantity
            order = Order(
                id=order_id,
                buyer_id=thread.buyer_id,
                producer_id=thread.producer_id,
                producer_name=thread.producer_name,
                created_at_label="Oferta aceptada hoy",
                stage="En Proceso",
                delivery_method="camion_productor",
                delivery_fee_rd=0,
                payment_method="contra_entrega",
                destination=current_user.saved_address or f"Destino en {current_user.province}",
                total_rd=total,
            )
            order.items.append(
                OrderItem(
                    product_id=thread.product_id,
                    lot_name=thread.lot_name,
                    producer_name=thread.producer_name,
                    province=thread.province,
                    unit=thread.unit,
                    unit_price_rd=msg.proposed_price_rd,
                    quantity=msg.offer_quantity,
                    image_url=thread.lot_image_url,
                )
            )
            db.add(order)
            db.commit()
            NotificationService.create(
                db,
                user_id=thread.buyer_id,
                title=f"Oferta aceptada · Pedido #{order.id}",
                body=f"Se generó el pedido por {msg.offer_quantity} × {thread.lot_name}.",
                category="pedido",
                related_id=order.id,
            )

        db.refresh(thread)
        return MessageService.thread_to_schema(thread)
