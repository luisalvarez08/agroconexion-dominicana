from typing import List, Optional

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.product import Product


class ProductRepository:
    @staticmethod
    def list_products(
        db: Session,
        category: Optional[str] = None,
        province: Optional[str] = None,
        query: Optional[str] = None,
        producer_id: Optional[str] = None,
    ) -> List[Product]:
        stmt = select(Product)
        if category and category != "todos":
            stmt = stmt.where(Product.category == category)
        if province and province != "Todas las provincias":
            stmt = stmt.where(Product.province == province)
        if producer_id:
            stmt = stmt.where(Product.producer_id == producer_id)
        if query and query.strip():
            like_pattern = f"%{query.strip()}%"
            stmt = stmt.where(
                or_(
                    Product.name.ilike(like_pattern),
                    Product.producer_name.ilike(like_pattern),
                    Product.cooperative_name.ilike(like_pattern),
                    Product.province.ilike(like_pattern),
                )
            )
        stmt = stmt.order_by(Product.created_at.desc())
        return list(db.scalars(stmt))

    @staticmethod
    def get_by_id(db: Session, product_id: str) -> Optional[Product]:
        return db.scalar(select(Product).where(Product.id == product_id))

    @staticmethod
    def count_all(db: Session) -> int:
        return db.scalar(select(func.count(Product.id))) or 0

    @staticmethod
    def save(db: Session, product: Product) -> Product:
        db.add(product)
        db.commit()
        db.refresh(product)
        return product

    @staticmethod
    def delete(db: Session, product: Product) -> None:
        db.delete(product)
        db.commit()
