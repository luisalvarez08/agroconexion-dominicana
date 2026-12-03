from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

UserRole = Literal["comprador", "productor", "admin"]


class UserOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)

    id: str
    email: str
    name: str
    organization: str
    role: UserRole
    province: str
    phone: str
    jad_code: str = Field(..., alias="jadCode")
    verified: bool
    is_active: bool = Field(..., alias="isActive")
    saved_address: str = Field(..., alias="savedAddress")
    document_id: str = Field("", alias="documentId")
    profile_image_url: str = Field("", alias="profileImageUrl")


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    name: Optional[str] = Field(default=None, min_length=2, max_length=160)
    organization: Optional[str] = Field(default=None, max_length=200)
    role: Optional[Literal["comprador", "productor"]] = None
    province: Optional[str] = Field(default=None, min_length=2, max_length=80)
    phone: Optional[str] = Field(default=None, max_length=40)
    saved_address: Optional[str] = Field(default=None, alias="savedAddress", max_length=400)
    document_id: Optional[str] = Field(default=None, alias="documentId", max_length=40)


class UserVerifyRequest(BaseModel):
    verified: bool
    is_active: Optional[bool] = Field(default=None, alias="isActive")

    model_config = ConfigDict(populate_by_name=True)


class AdminOverviewOut(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    total_users: int = Field(..., alias="totalUsers")
    verified_producers: int = Field(..., alias="verifiedProducers")
    total_products: int = Field(..., alias="totalProducts")
    active_orders: int = Field(..., alias="activeOrders")
    open_incidents: int = Field(..., alias="openIncidents")
    total_volume_rd: int = Field(..., alias="totalVolumeRD")
