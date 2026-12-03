from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Product(Base):
    __tablename__ = "products"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: f"lot-{uuid4().hex[:12]}"
    )
    producer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    province: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    municipality: Mapped[str] = mapped_column(String(120), nullable=False)
    producer_name: Mapped[str] = mapped_column(String(160), nullable=False)
    cooperative_name: Mapped[str] = mapped_column(String(180), nullable=False)
    verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    price_rd: Mapped[int] = mapped_column(Integer, nullable=False)
    unit: Mapped[str] = mapped_column(String(80), nullable=False)
    available_qty: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    min_order_qty: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(
        String(40), nullable=False, default="Disponible ahora", index=True
    )
    harvest_date: Mapped[str] = mapped_column(
        String(120), nullable=False, default="Cosecha de hoy"
    )
    quality_grade: Mapped[str] = mapped_column(
        String(160), nullable=False, default="Primera Selección"
    )
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    truck_option: Mapped[str] = mapped_column(
        String(40), nullable=False, default="ambos"
    )
    freight_mode: Mapped[str] = mapped_column(
        String(40), nullable=False, default="por_km"
    )
    freight_rate_per_km_rd: Mapped[int] = mapped_column(
        Integer, nullable=False, default=50
    )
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

    producer = relationship("User", back_populates="products")
    order_items = relationship("OrderItem", back_populates="product")
