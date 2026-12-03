from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class NegotiationThread(Base):
    __tablename__ = "negotiation_threads"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: f"thread-{uuid4().hex[:10]}"
    )
    product_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    buyer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    producer_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    lot_name: Mapped[str] = mapped_column(String(180), nullable=False)
    lot_image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    list_price_rd: Mapped[int] = mapped_column(Integer, nullable=False)
    unit: Mapped[str] = mapped_column(String(80), nullable=False)
    producer_name: Mapped[str] = mapped_column(String(160), nullable=False)
    province: Mapped[str] = mapped_column(String(80), nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    unread_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    messages = relationship(
        "ChatMessage",
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="ChatMessage.created_at.asc()",
        lazy="selectin",
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: f"m-{uuid4().hex[:12]}"
    )
    thread_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("negotiation_threads.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sender_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    sender_role: Mapped[str] = mapped_column(String(24), nullable=False, default="yo")
    text: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp_label: Mapped[str] = mapped_column(
        String(40), nullable=False, default="Ahora"
    )
    proposed_price_rd: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    offer_quantity: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    offer_unit: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    offer_status: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    thread = relationship("NegotiationThread", back_populates="messages")
