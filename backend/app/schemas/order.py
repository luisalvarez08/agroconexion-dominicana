from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

OrderStage = Literal["En Proceso", "En Camino", "Entregado"]
DeliveryMethod = Literal[
    "cooperativa", "finca", "camion_productor", "comprador_lleva"
]
FreightPricingChoice = Literal["por_km", "negociar", "gratis_incluido"]
PaymentMethod = Literal["contra_entrega", "transferencia"]
RouteIncidentSeverity = Literal["demora", "alerta"]


class CheckoutItemInput(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    lot_id: str = Field(..., alias="lotId", min_length=1, max_length=64)
    quantity: int = Field(..., gt=0, le=1_000_000)


class ProducerDispatchConfigInput(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    delivery_method: Literal["camion_productor", "comprador_lleva"] = Field(
        ..., alias="deliveryMethod"
    )
    freight_pricing: FreightPricingChoice = Field(..., alias="freightPricing")
    distance_km: int = Field(default=0, alias="distanceKm", ge=0, le=2000)


class CheckoutRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    items: List[CheckoutItemInput] = Field(..., min_length=1)
    dispatch_by_producer: Dict[str, ProducerDispatchConfigInput] = Field(
        default_factory=dict, alias="dispatchByProducer"
    )
    payment_method: PaymentMethod = Field(
        default="contra_entrega", alias="paymentMethod"
    )
    destination: str = Field(..., min_length=3, max_length=400)


class RouteIncidentCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    title: str = Field(..., min_length=3, max_length=200)
    detail: str = Field(..., min_length=3, max_length=2000)
    location: str = Field(..., min_length=2, max_length=200)
    delay_minutes: Optional[int] = Field(
        default=None, alias="delayMinutes", ge=0, le=10080
    )
    severity: RouteIncidentSeverity = "demora"


class RouteIncidentOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    title: str
    detail: str
    location: str
    reported_at: str = Field(..., alias="reportedAt")
    delay_minutes: Optional[int] = Field(default=None, alias="delayMinutes")
    severity: RouteIncidentSeverity
    resolved: bool


class OrderLineItemOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    lot_id: str = Field(..., alias="lotId")
    lot_name: str = Field(..., alias="lotName")
    producer_name: str = Field(..., alias="producerName")
    province: str
    unit: str
    unit_price_rd: int = Field(..., alias="unitPriceRD")
    quantity: int
    image_url: str = Field(..., alias="imageUrl")


class OrderOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    buyer_id: Optional[str] = Field(default=None, alias="buyerId")
    producer_id: Optional[str] = Field(default=None, alias="producerId")
    created_at: str = Field(..., alias="createdAt")
    stage: OrderStage
    delivery_method: DeliveryMethod = Field(..., alias="deliveryMethod")
    delivery_fee_rd: int = Field(..., alias="deliveryFeeRD")
    freight_pricing: Optional[FreightPricingChoice] = Field(
        default=None, alias="freightPricing"
    )
    distance_km: Optional[int] = Field(default=None, alias="distanceKm")
    rate_per_km_rd: Optional[int] = Field(default=None, alias="ratePerKmRD")
    payment_method: PaymentMethod = Field(..., alias="paymentMethod")
    destination: str
    items: List[OrderLineItemOut]
    total_rd: int = Field(..., alias="totalRD")
    route_incident: Optional[RouteIncidentOut] = Field(
        default=None, alias="routeIncident"
    )
