from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

ProductCategory = Literal["platanos", "vegetales", "frutas", "granos", "cafe_cacao"]
LotStatus = Literal["Disponible ahora", "En Cosecha", "Agotado"]
TruckOption = Literal["incluido_flete", "solo_comprador", "ambos"]
FreightMode = Literal["por_km", "negociable", "incluido"]


def validate_safe_image_url(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("La URL de imagen no puede estar vacía.")
    lower = cleaned.lower()
    if lower.startswith(("javascript:", "vbscript:", "data:text/html")):
        raise ValueError("URL de imagen no permitida por seguridad.")
    if not (
        lower.startswith("https://")
        or lower.startswith("http://")
        or lower.startswith("/assets/")
        or lower.startswith("/src/assets/")
        or lower.startswith("data:image/")
    ):
        raise ValueError("La URL de imagen debe usar https:// o una ruta local válida.")
    return cleaned


class ProductCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: str = Field(..., min_length=2, max_length=180)
    category: ProductCategory
    province: str = Field(..., min_length=2, max_length=80)
    municipality: str = Field(..., min_length=2, max_length=120)
    producer_name: Optional[str] = Field(default=None, alias="producerName", max_length=160)
    cooperative_name: Optional[str] = Field(
        default=None, alias="cooperativeName", max_length=180
    )
    price_rd: int = Field(..., alias="priceRD", gt=0, le=1_000_000)
    unit: str = Field(..., min_length=2, max_length=80)
    available_qty: int = Field(..., alias="availableQty", ge=0, le=1_000_000)
    min_order_qty: int = Field(..., alias="minOrderQty", gt=0, le=100_000)
    status: LotStatus = "Disponible ahora"
    harvest_date: str = Field(default="Cosecha de hoy", alias="harvestDate", max_length=120)
    quality_grade: str = Field(
        default="Primera Selección", alias="qualityGrade", max_length=160
    )
    description: str = Field(default="", max_length=2000)
    image_url: str = Field(..., alias="imageUrl", max_length=500)
    truck_option: TruckOption = Field(default="ambos", alias="truckOption")
    freight_mode: FreightMode = Field(default="por_km", alias="freightMode")
    freight_rate_per_km_rd: int = Field(
        default=50, alias="freightRatePerKmRD", ge=0, le=10_000
    )

    @field_validator("image_url")
    @classmethod
    def check_image_url(cls, v: str) -> str:
        return validate_safe_image_url(v)


class ProductUpdate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    price_rd: Optional[int] = Field(default=None, alias="priceRD", gt=0, le=1_000_000)
    unit: Optional[str] = Field(default=None, min_length=2, max_length=80)
    min_order_qty: Optional[int] = Field(default=None, alias="minOrderQty", gt=0, le=100_000)
    status: Optional[LotStatus] = None
    quality_grade: Optional[str] = Field(default=None, alias="qualityGrade", max_length=160)
    description: Optional[str] = Field(default=None, max_length=2000)
    truck_option: Optional[TruckOption] = Field(default=None, alias="truckOption")
    freight_mode: Optional[FreightMode] = Field(default=None, alias="freightMode")
    freight_rate_per_km_rd: Optional[int] = Field(
        default=None, alias="freightRatePerKmRD", ge=0, le=10_000
    )


class ProductStockAdjust(BaseModel):
    delta: int = Field(..., ge=-100_000, le=100_000)


class ProductOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    id: str
    producer_id: str = Field(..., alias="producerId")
    name: str
    category: ProductCategory
    province: str
    municipality: str
    producer_name: str = Field(..., alias="producerName")
    cooperative_name: str = Field(..., alias="cooperativeName")
    verified: bool
    price_rd: int = Field(..., alias="priceRD")
    unit: str
    available_qty: int = Field(..., alias="availableQty")
    min_order_qty: int = Field(..., alias="minOrderQty")
    status: LotStatus
    harvest_date: str = Field(..., alias="harvestDate")
    quality_grade: str = Field(..., alias="qualityGrade")
    description: str
    image_url: str = Field(..., alias="imageUrl")
    is_mine: bool = Field(default=False, alias="isMine")
    truck_option: TruckOption = Field(..., alias="truckOption")
    freight_mode: FreightMode = Field(..., alias="freightMode")
    freight_rate_per_km_rd: int = Field(..., alias="freightRatePerKmRD")
