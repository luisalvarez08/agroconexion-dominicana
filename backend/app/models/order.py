from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    buyer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    producer_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    producer_name: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    created_at_label: Mapped[str] = mapped_column(
        String(80), nullable=False, default="Ahora mismo"
    )
    stage: Mapped[str] = mapped_column(
        String(32), nullable=False, default="En Proceso", index=True
    )
    delivery_method: Mapped[str] = mapped_column(
        String(40), nullable=False, default="camion_productor"
    )
    delivery_fee_rd: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    freight_pricing: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    distance_km: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    rate_per_km_rd: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    payment_method: Mapped[str] = mapped_column(
        String(32), nullable=False, default="contra_entrega"
    )
    destination: Mapped[str] = mapped_column(Text, nullable=False)
    total_rd: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    buyer = relationship(
        "User", foreign_keys=[buyer_id], back_populates="buyer_orders"
    )
    items = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    route_incident = relationship(
        "RouteIncident",
        back_populates="order",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    order_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    product_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    lot_name: Mapped[str] = mapped_column(String(180), nullable=False)
    producer_name: Mapped[str] = mapped_column(String(160), nullable=False)
    province: Mapped[str] = mapped_column(String(80), nullable=False)
    unit: Mapped[str] = mapped_column(String(80), nullable=False)
    unit_price_rd: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")


class RouteIncident(Base):
    __tablename__ = "route_incidents"

    id: Mapped[str] = mapped_column(
        String(40), primary_key=True, default=lambda: f"inc-{uuid4().hex[:10]}"
    )
    order_id: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    detail: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[str] = mapped_column(String(200), nullable=False)
    reported_at_label: Mapped[str] = mapped_column(
        String(80), nullable=False, default="Ahora mismo"
    )
    delay_minutes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    severity: Mapped[str] = mapped_column(String(24), nullable=False, default="demora")
    resolved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    order = relationship("Order", back_populates="route_incident")
