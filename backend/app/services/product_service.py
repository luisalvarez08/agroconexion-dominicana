from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.user import User
from app.repositories.product_repo import ProductRepository
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate


class ProductService:
    @staticmethod
    def to_schema(
        product: Product, current_user: Optional[User] = None
    ) -> ProductOut:
        is_mine = bool(
            current_user and (product.producer_id == current_user.id)
        )
        return ProductOut(
            id=product.id,
            producerId=product.producer_id,
            name=product.name,
            category=product.category,  # type: ignore[arg-type]
            province=product.province,
            municipality=product.municipality,
            producerName=product.producer_name,
            cooperativeName=product.cooperative_name,
            verified=product.verified,
            priceRD=product.price_rd,
            unit=product.unit,
            availableQty=product.available_qty,
            minOrderQty=product.min_order_qty,
            status=product.status,  # type: ignore[arg-type]
            harvestDate=product.harvest_date,
            qualityGrade=product.quality_grade,
            description=product.description,
            imageUrl=product.image_url,
            isMine=is_mine,
            truckOption=product.truck_option,  # type: ignore[arg-type]
            freightMode=product.freight_mode,  # type: ignore[arg-type]
            freightRatePerKmRD=product.freight_rate_per_km_rd,
        )

    @staticmethod
    def list_products(
        db: Session,
        current_user: Optional[User] = None,
        category: Optional[str] = None,
        province: Optional[str] = None,
        query: Optional[str] = None,
        producer_id: Optional[str] = None,
    ) -> List[ProductOut]:
        items = ProductRepository.list_products(
            db,
            category=category,
            province=province,
            query=query,
            producer_id=producer_id,
        )
        return [ProductService.to_schema(p, current_user) for p in items]

    @staticmethod
    def create_product(
        db: Session, current_user: User, payload: ProductCreate
    ) -> ProductOut:
        product = Product(
            producer_id=current_user.id,
            name=payload.name.strip(),
            category=payload.category,
            province=payload.province,
            municipality=payload.municipality.strip(),
            producer_name=(payload.producer_name or current_user.name).strip(),
            cooperative_name=(
                payload.cooperative_name
                or current_user.organization
                or "Productor Independiente"
            ).strip(),
            verified=current_user.verified,
            price_rd=payload.price_rd,
            unit=payload.unit.strip(),
            available_qty=payload.available_qty,
            min_order_qty=min(payload.min_order_qty, max(1, payload.available_qty)),
            status="Agotado" if payload.available_qty == 0 else payload.status,
            harvest_date=payload.harvest_date.strip(),
            quality_grade=payload.quality_grade.strip(),
            description=payload.description.strip(),
            image_url=payload.image_url,
            truck_option=payload.truck_option,
            freight_mode=payload.freight_mode,
            freight_rate_per_km_rd=(
                0 if payload.freight_mode != "por_km" else payload.freight_rate_per_km_rd
            ),
        )
        ProductRepository.save(db, product)
        return ProductService.to_schema(product, current_user)

    @staticmethod
    def _ensure_owner_or_admin(product: Product, user: User) -> None:
        if user.role != "admin" and product.producer_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el productor dueño del lote o un administrador puede modificarlo.",
            )

    @staticmethod
    def update_product(
        db: Session, current_user: User, product_id: str, payload: ProductUpdate
    ) -> ProductOut:
        product = ProductRepository.get_by_id(db, product_id)
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Lote no encontrado."
            )
        ProductService._ensure_owner_or_admin(product, current_user)

        if payload.name is not None:
            product.name = payload.name.strip()
        if payload.price_rd is not None:
            product.price_rd = payload.price_rd
        if payload.unit is not None:
            product.unit = payload.unit.strip()
        if payload.min_order_qty is not None:
            product.min_order_qty = payload.min_order_qty
        if payload.status is not None:
            product.status = payload.status
        if payload.quality_grade is not None:
            product.quality_grade = payload.quality_grade.strip()
        if payload.description is not None:
            product.description = payload.description.strip()
        if payload.truck_option is not None:
            product.truck_option = payload.truck_option
        if payload.freight_mode is not None:
            product.freight_mode = payload.freight_mode
        if payload.freight_rate_per_km_rd is not None:
            product.freight_rate_per_km_rd = payload.freight_rate_per_km_rd

        ProductRepository.save(db, product)
        return ProductService.to_schema(product, current_user)

    @staticmethod
    def adjust_stock(
        db: Session, current_user: User, product_id: str, delta: int
    ) -> ProductOut:
        product = ProductRepository.get_by_id(db, product_id)
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Lote no encontrado."
            )
        ProductService._ensure_owner_or_admin(product, current_user)

        next_qty = max(0, product.available_qty + delta)
        product.available_qty = next_qty
        if next_qty == 0:
            product.status = "Agotado"
        elif product.status == "Agotado" and next_qty > 0:
            product.status = "Disponible ahora"

        ProductRepository.save(db, product)
        return ProductService.to_schema(product, current_user)

    @staticmethod
    def delete_product(
        db: Session, current_user: User, product_id: str
    ) -> None:
        product = ProductRepository.get_by_id(db, product_id)
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Lote no encontrado."
            )
        ProductService._ensure_owner_or_admin(product, current_user)
        ProductRepository.delete(db, product)
