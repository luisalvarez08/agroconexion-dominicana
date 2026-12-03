from typing import List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.order import Order, RouteIncident


class OrderRepository:
    @staticmethod
    def get_by_id(db: Session, order_id: str) -> Optional[Order]:
        return db.scalar(select(Order).where(Order.id == order_id))

    @staticmethod
    def list_for_user(db: Session, user_id: str, role: str) -> List[Order]:
        stmt = select(Order).order_by(Order.created_at.desc())
        if role != "admin":
            stmt = stmt.where(
                or_(Order.buyer_id == user_id, Order.producer_id == user_id)
            )
        return list(db.scalars(stmt))

    @staticmethod
    def list_all(db: Session) -> List[Order]:
        return list(db.scalars(select(Order).order_by(Order.created_at.desc())))

    @staticmethod
    def list_open_incidents(db: Session) -> List[RouteIncident]:
        return list(
            db.scalars(
                select(RouteIncident)
                .where(RouteIncident.resolved.is_(False))
                .order_by(RouteIncident.created_at.desc())
            )
        )

    @staticmethod
    def count_active(db: Session) -> int:
        return (
            db.scalar(
                select(func.count(Order.id)).where(Order.stage != "Entregado")
            )
            or 0
        )

    @staticmethod
    def count_open_incidents(db: Session) -> int:
        return (
            db.scalar(
                select(func.count(RouteIncident.id)).where(
                    RouteIncident.resolved.is_(False)
                )
            )
            or 0
        )

    @staticmethod
    def sum_total_volume(db: Session) -> int:
        return db.scalar(select(func.coalesce(func.sum(Order.total_rd), 0))) or 0

    @staticmethod
    def save(db: Session, order: Order) -> Order:
        db.add(order)
        db.commit()
        db.refresh(order)
        return order

    @staticmethod
    def delete(db: Session, order: Order) -> None:
        db.delete(order)
        db.commit()
