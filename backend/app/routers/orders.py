from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.order import CheckoutRequest, OrderOut, RouteIncidentCreate
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["Pedidos y Logística"])


@router.get(
    "/",
    response_model=List[OrderOut],
    summary="Listar pedidos del usuario o todos para admin",
)
def list_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[OrderOut]:
    return OrderService.list_orders(db, current_user)


@router.post(
    "/checkout",
    response_model=List[OrderOut],
    status_code=status.HTTP_201_CREATED,
    summary="Confirmar carrito multiproveedor (genera 1 pedido por productor)",
)
def checkout_orders(
    payload: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[OrderOut]:
    return OrderService.checkout(db, current_user, payload)


@router.patch(
    "/{order_id}/stage",
    response_model=OrderOut,
    summary="Avanzar ruta del pedido (En Proceso -> En Camino -> Entregado)",
)
def advance_order_stage(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderOut:
    return OrderService.advance_stage(db, current_user, order_id)


@router.post(
    "/{order_id}/incident",
    response_model=OrderOut,
    summary="Reportar percance en camino para alertar al comprador",
)
def report_route_incident(
    order_id: str,
    payload: RouteIncidentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderOut:
    return OrderService.report_incident(db, current_user, order_id, payload)


@router.patch(
    "/{order_id}/incident/resolve",
    response_model=OrderOut,
    summary="Marcar percance en camino como resuelto",
)
def resolve_route_incident(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OrderOut:
    return OrderService.resolve_incident(db, current_user, order_id)


@router.delete(
    "/{order_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Cancelar pedido en proceso y restaurar inventario",
)
def cancel_order(
    order_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    OrderService.cancel_order(db, current_user, order_id)
