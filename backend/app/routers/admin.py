from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_roles
from app.models.user import User
from app.repositories.order_repo import OrderRepository
from app.repositories.product_repo import ProductRepository
from app.repositories.user_repo import UserRepository
from app.schemas.order import OrderOut
from app.schemas.user import AdminOverviewOut, UserOut
from app.services.auth_service import AuthService
from app.services.order_service import OrderService

router = APIRouter(prefix="/admin", tags=["Panel Administrativo"])


@router.get(
    "/overview",
    response_model=AdminOverviewOut,
    summary="Resumen operativo de la plataforma (solo administradores)",
)
def get_admin_overview(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> AdminOverviewOut:
    return AdminOverviewOut(
        totalUsers=UserRepository.count_users(db),
        verifiedProducers=UserRepository.count_verified_producers(db),
        totalProducts=ProductRepository.count_all(db),
        activeOrders=OrderRepository.count_active(db),
        openIncidents=OrderRepository.count_open_incidents(db),
        totalVolumeRD=OrderRepository.sum_total_volume(db),
    )


@router.get(
    "/users",
    response_model=List[UserOut],
    summary="Directorio completo de usuarios",
)
def admin_list_users(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> List[UserOut]:
    return [AuthService.user_to_schema(u) for u in UserRepository.list_all(db)]


@router.get(
    "/orders",
    response_model=List[OrderOut],
    summary="Todos los pedidos registrados",
)
def admin_list_orders(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> List[OrderOut]:
    return [OrderService.to_schema(o) for o in OrderRepository.list_all(db)]
