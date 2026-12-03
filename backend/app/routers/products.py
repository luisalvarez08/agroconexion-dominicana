from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import (
    get_current_user,
    get_optional_current_user,
    require_roles,
)
from app.models.user import User
from app.repositories.product_repo import ProductRepository
from app.schemas.product import (
    ProductCreate,
    ProductOut,
    ProductStockAdjust,
    ProductUpdate,
)
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["Productos y Lotes"])


@router.get("/", response_model=List[ProductOut], summary="Listar lotes agrícolas")
def list_products(
    category: Optional[str] = Query(default=None),
    province: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    mine: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> List[ProductOut]:
    producer_id = current_user.id if (mine and current_user) else None
    return ProductService.list_products(
        db,
        current_user=current_user,
        category=category,
        province=province,
        query=q,
        producer_id=producer_id,
    )


@router.get("/{product_id}", response_model=ProductOut, summary="Detalle de un lote")
def get_product(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
) -> ProductOut:
    product = ProductRepository.get_by_id(db, product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Lote no encontrado."
        )
    return ProductService.to_schema(product, current_user)


@router.post(
    "/",
    response_model=ProductOut,
    status_code=status.HTTP_201_CREATED,
    summary="Publicar nuevo lote agrícola",
)
def create_product(
    payload: ProductCreate,
    current_user: User = Depends(require_roles("productor", "admin")),
    db: Session = Depends(get_db),
) -> ProductOut:
    return ProductService.create_product(db, current_user, payload)


@router.patch(
    "/{product_id}",
    response_model=ProductOut,
    summary="Editar un lote publicado",
)
def update_product(
    product_id: str,
    payload: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductOut:
    return ProductService.update_product(db, current_user, product_id, payload)


@router.patch(
    "/{product_id}/stock",
    response_model=ProductOut,
    summary="Ajustar inventario disponible",
)
def adjust_stock(
    product_id: str,
    payload: ProductStockAdjust,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductOut:
    return ProductService.adjust_stock(db, current_user, product_id, payload.delta)


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Retirar lote del catálogo",
)
def delete_product(
    product_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    ProductService.delete_product(db, current_user, product_id)
