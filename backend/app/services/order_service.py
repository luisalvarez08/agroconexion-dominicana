import math
import random
import unicodedata
from typing import Dict, List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.order import Order, OrderItem, RouteIncident
from app.models.product import Product
from app.models.user import User
from app.repositories.order_repo import OrderRepository
from app.repositories.product_repo import ProductRepository
from app.schemas.order import (
    CheckoutRequest,
    OrderLineItemOut,
    OrderOut,
    RouteIncidentCreate,
    RouteIncidentOut,
)
from app.services.notification_service import NotificationService

DEFAULT_FREIGHT_RATE_PER_KM = 50

PROVINCE_COORDS: Dict[str, tuple[float, float]] = {
    "Azua": (18.453, -70.735),
    "Baoruco": (18.487, -71.418),
    "Barahona": (18.208, -71.101),
    "Dajabón": (19.549, -71.708),
    "Duarte": (19.301, -70.252),
    "El Seibo": (18.765, -69.039),
    "Elías Piña": (18.878, -71.705),
    "Espaillat": (19.393, -70.526),
    "Hato Mayor": (18.763, -69.257),
    "Hermanas Mirabal": (19.374, -70.358),
    "Independencia": (18.491, -71.857),
    "La Altagracia": (18.615, -68.708),
    "La Romana": (18.427, -68.973),
    "La Vega": (19.222, -70.529),
    "María Trinidad Sánchez": (19.375, -69.852),
    "Monseñor Nouel": (18.937, -70.409),
    "Monte Cristi": (19.848, -71.646),
    "Monte Plata": (18.807, -69.784),
    "Pedernales": (18.038, -71.744),
    "Peravia": (18.279, -70.332),
    "Puerto Plata": (19.793, -70.688),
    "Samaná": (19.205, -69.336),
    "San Cristóbal": (18.416, -70.106),
    "San José de Ocoa": (18.547, -70.506),
    "San Juan": (18.806, -71.229),
    "San Pedro de Macorís": (18.454, -69.308),
    "Sánchez Ramírez": (19.054, -70.149),
    "Santiago": (19.451, -70.697),
    "Santiago Rodríguez": (19.471, -71.341),
    "Santo Domingo": (18.486, -69.931),
    "Valverde": (19.552, -71.078),
}


def _normalize(text: str) -> str:
    return "".join(
        c
        for c in unicodedata.normalize("NFD", text.lower())
        if unicodedata.category(c) != "Mn"
    )


def detect_province(text: str, fallback: str = "Santo Domingo") -> str:
    norm = _normalize(text)
    for province in PROVINCE_COORDS:
        if _normalize(province) in norm:
            return province
    if "distrito nacional" in norm or "duarte" in norm:
        return "Santo Domingo"
    if "bani" in norm:
        return "Peravia"
    if "constanza" in norm or "jarabacoa" in norm:
        return "La Vega"
    if "san francisco" in norm:
        return "Duarte"
    if "higuey" in norm or "punta cana" in norm:
        return "La Altagracia"
    return fallback


def estimate_distance_km(
    from_province: str, destination: str, fallback: str = "Santo Domingo"
) -> int:
    target = detect_province(destination, fallback)
    origin = PROVINCE_COORDS.get(from_province)
    dest = PROVINCE_COORDS.get(target)
    if not origin or not dest:
        return 110
    if from_province == target:
        return 22
    r = 6371.0
    d_lat = math.radians(dest[0] - origin[0])
    d_lng = math.radians(dest[1] - origin[1])
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(origin[0]))
        * math.cos(math.radians(dest[0]))
        * math.sin(d_lng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return max(18, round(r * c * 1.28))


class OrderService:
    @staticmethod
    def to_schema(order: Order) -> OrderOut:
        incident_out = None
        if order.route_incident:
            inc = order.route_incident
            incident_out = RouteIncidentOut(
                id=inc.id,
                title=inc.title,
                detail=inc.detail,
                location=inc.location,
                reportedAt=inc.reported_at_label,
                delayMinutes=inc.delay_minutes,
                severity=inc.severity,  # type: ignore[arg-type]
                resolved=inc.resolved,
            )

        return OrderOut(
            id=order.id,
            buyerId=order.buyer_id,
            producerId=order.producer_id,
            createdAt=order.created_at_label,
            stage=order.stage,  # type: ignore[arg-type]
            deliveryMethod=order.delivery_method,  # type: ignore[arg-type]
            deliveryFeeRD=order.delivery_fee_rd,
            freightPricing=order.freight_pricing,  # type: ignore[arg-type]
            distanceKm=order.distance_km,
            ratePerKmRD=order.rate_per_km_rd,
            paymentMethod=order.payment_method,  # type: ignore[arg-type]
            destination=order.destination,
            items=[
                OrderLineItemOut(
                    lotId=item.product_id or "",
                    lotName=item.lot_name,
                    producerName=item.producer_name,
                    province=item.province,
                    unit=item.unit,
                    unitPriceRD=item.unit_price_rd,
                    quantity=item.quantity,
                    imageUrl=item.image_url,
                )
                for item in order.items
            ],
            totalRD=order.total_rd,
            routeIncident=incident_out,
        )

    @staticmethod
    def list_orders(db: Session, current_user: User) -> List[OrderOut]:
        orders = OrderRepository.list_for_user(db, current_user.id, current_user.role)
        return [OrderService.to_schema(o) for o in orders]

    @staticmethod
    def checkout(
        db: Session, current_user: User, payload: CheckoutRequest
    ) -> List[OrderOut]:
        grouped: Dict[str, Dict] = {}
        loaded_products: Dict[str, Product] = {}

        for line in payload.items:
            product = ProductRepository.get_by_id(db, line.lot_id)
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"El lote '{line.lot_id}' no existe.",
                )
            if product.available_qty < line.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Stock insuficiente para '{product.name}' (disponible: {product.available_qty}).",
                )
            loaded_products[product.id] = product
            producer_key = f"{product.producer_name}::{product.province}"
            if producer_key not in grouped:
                grouped[producer_key] = {
                    "producer_id": product.producer_id,
                    "producer_name": product.producer_name,
                    "province": product.province,
                    "truck_option": product.truck_option,
                    "freight_mode": product.freight_mode,
                    "rate": product.freight_rate_per_km_rd or DEFAULT_FREIGHT_RATE_PER_KM,
                    "subtotal": 0,
                    "lines": [],
                }
            grouped[producer_key]["lines"].append((product, line.quantity))
            grouped[producer_key]["subtotal"] += product.price_rd * line.quantity

        created_orders: List[Order] = []
        base_num = random.randint(2200, 8900)

        for idx, (producer_key, group) in enumerate(grouped.items()):
            dispatch = payload.dispatch_by_producer.get(producer_key)
            delivery_method = (
                dispatch.delivery_method
                if dispatch
                else (
                    "comprador_lleva"
                    if group["truck_option"] == "solo_comprador"
                    else "camion_productor"
                )
            )
            rate = (
                group["rate"]
                if group["rate"] > 0
                else DEFAULT_FREIGHT_RATE_PER_KM
            )
            distance_km = (
                dispatch.distance_km
                if dispatch and dispatch.distance_km > 0
                else estimate_distance_km(
                    group["province"], payload.destination, current_user.province
                )
            )
            if delivery_method == "comprador_lleva":
                freight_pricing = "gratis_incluido"
            elif dispatch:
                freight_pricing = dispatch.freight_pricing
            elif group["freight_mode"] == "incluido":
                freight_pricing = "gratis_incluido"
            elif group["freight_mode"] == "negociable":
                freight_pricing = "negociar"
            else:
                freight_pricing = "por_km"

            delivery_fee = (
                0
                if (delivery_method == "comprador_lleva" or freight_pricing != "por_km")
                else max(0, round(distance_km)) * max(0, round(rate))
            )

            order_id = f"AC-{base_num + idx}"
            while OrderRepository.get_by_id(db, order_id) is not None:
                order_id = f"AC-{random.randint(1000, 99999)}"

            destination_text = (
                f"Comprador lo lleva · Retiro en finca ({group['producer_name']}, {group['province']})"
                if delivery_method == "comprador_lleva"
                else payload.destination.strip()
            )

            order = Order(
                id=order_id,
                buyer_id=current_user.id,
                producer_id=group["producer_id"],
                producer_name=group["producer_name"],
                created_at_label="Ahora mismo",
                stage="En Proceso",
                delivery_method=delivery_method,
                delivery_fee_rd=delivery_fee,
                freight_pricing=freight_pricing,
                distance_km=(
                    distance_km
                    if delivery_method == "camion_productor"
                    and freight_pricing == "por_km"
                    else None
                ),
                rate_per_km_rd=(
                    rate
                    if delivery_method == "camion_productor"
                    and freight_pricing == "por_km"
                    else None
                ),
                payment_method=payload.payment_method,
                destination=destination_text,
                total_rd=group["subtotal"] + delivery_fee,
            )

            for product, qty in group["lines"]:
                order.items.append(
                    OrderItem(
                        product_id=product.id,
                        lot_name=product.name,
                        producer_name=product.producer_name,
                        province=product.province,
                        unit=product.unit,
                        unit_price_rd=product.price_rd,
                        quantity=qty,
                        image_url=product.image_url,
                    )
                )
                product.available_qty = max(0, product.available_qty - qty)
                if product.available_qty == 0:
                    product.status = "Agotado"
                db.add(product)

            db.add(order)
            created_orders.append(order)

        db.commit()
        for order in created_orders:
            db.refresh(order)
            NotificationService.create(
                db,
                user_id=current_user.id,
                title=f"Pedido #{order.id} confirmado",
                body=f"Despacho registrado con {order.producer_name} por RD$ {order.total_rd:,}.",
                category="pedido",
                related_id=order.id,
            )
            if order.producer_id and order.producer_id != current_user.id:
                NotificationService.create(
                    db,
                    user_id=order.producer_id,
                    title=f"Nuevo pedido #{order.id}",
                    body=f"{current_user.name} confirmó un pedido por RD$ {order.total_rd:,}.",
                    category="pedido",
                    related_id=order.id,
                )

        return [OrderService.to_schema(o) for o in created_orders]

    @staticmethod
    def _ensure_order_participant(order: Order, user: User) -> None:
        if user.role == "admin":
            return
        if order.buyer_id != user.id and order.producer_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes acceso a este pedido.",
            )

    @staticmethod
    def advance_stage(db: Session, current_user: User, order_id: str) -> OrderOut:
        """Avance de etapa con roles estrictos:
        - El PRODUCTOR gestiona el flete/ruta: En Proceso → En Camino.
        - El COMPRADOR confirma la recepción: En Camino → Entregado.
        - El ADMIN puede hacer ambas transiciones.
        """
        order = OrderRepository.get_by_id(db, order_id)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado."
            )
        OrderService._ensure_order_participant(order, current_user)

        is_producer = (
            current_user.role == "productor"
            and order.producer_id == current_user.id
        )
        is_buyer = (
            current_user.role == "comprador" and order.buyer_id == current_user.id
        )
        is_admin = current_user.role == "admin"

        sequence = ["En Proceso", "En Camino", "Entregado"]
        idx = sequence.index(order.stage) if order.stage in sequence else 0
        next_stage = sequence[min(len(sequence) - 1, idx + 1)]

        if next_stage == order.stage:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El pedido ya está Entregado.",
            )

        if next_stage == "En Camino" and not (is_producer or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el productor que despacha puede marcar el pedido En Camino.",
            )
        if next_stage == "Entregado" and not (is_buyer or is_admin):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el comprador puede confirmar la entrega de su pedido.",
            )

        order.stage = next_stage
        OrderRepository.save(db, order)

        NotificationService.create(
            db,
            user_id=order.buyer_id,
            title=f"Ruta actualizada · Pedido #{order.id}",
            body=f"Tu pedido ahora está en estado: {next_stage}.",
            category="pedido",
            related_id=order.id,
        )
        return OrderService.to_schema(order)

    @staticmethod
    def report_incident(
        db: Session,
        current_user: User,
        order_id: str,
        payload: RouteIncidentCreate,
    ) -> OrderOut:
        order = OrderRepository.get_by_id(db, order_id)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado."
            )
        OrderService._ensure_order_participant(order, current_user)

        if order.stage == "En Proceso":
            order.stage = "En Camino"

        if order.route_incident:
            inc = order.route_incident
            inc.title = payload.title.strip()
            inc.detail = payload.detail.strip()
            inc.location = payload.location.strip()
            inc.delay_minutes = payload.delay_minutes
            inc.severity = payload.severity
            inc.reported_at_label = "Ahora mismo"
            inc.resolved = False
        else:
            order.route_incident = RouteIncident(
                order_id=order.id,
                title=payload.title.strip(),
                detail=payload.detail.strip(),
                location=payload.location.strip(),
                reported_at_label="Ahora mismo",
                delay_minutes=payload.delay_minutes,
                severity=payload.severity,
                resolved=False,
            )

        OrderRepository.save(db, order)
        NotificationService.create(
            db,
            user_id=order.buyer_id,
            title=f"Percance en ruta · Pedido #{order.id}",
            body=f"{payload.title.strip()} ({payload.location.strip()}).",
            category="percance",
            related_id=order.id,
        )
        return OrderService.to_schema(order)

    @staticmethod
    def resolve_incident(db: Session, current_user: User, order_id: str) -> OrderOut:
        order = OrderRepository.get_by_id(db, order_id)
        if not order or not order.route_incident:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No hay percance activo en este pedido.",
            )
        OrderService._ensure_order_participant(order, current_user)
        order.route_incident.resolved = True
        OrderRepository.save(db, order)

        NotificationService.create(
            db,
            user_id=order.buyer_id,
            title=f"Percance resuelto · Pedido #{order.id}",
            body="El camión retomó su ruta normal hacia destino.",
            category="pedido",
            related_id=order.id,
        )
        return OrderService.to_schema(order)

    @staticmethod
    def cancel_order(db: Session, current_user: User, order_id: str) -> None:
        order = OrderRepository.get_by_id(db, order_id)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Pedido no encontrado."
            )
        if current_user.role != "admin" and order.buyer_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el comprador o administrador puede cancelar este pedido.",
            )
        if order.stage != "En Proceso":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Solo se pueden cancelar pedidos que aún están En Proceso.",
            )

        for item in order.items:
            if item.product_id:
                product = ProductRepository.get_by_id(db, item.product_id)
                if product:
                    product.available_qty += item.quantity
                    if product.status == "Agotado" and product.available_qty > 0:
                        product.status = "Disponible ahora"
                    db.add(product)

        OrderRepository.delete(db, order)
