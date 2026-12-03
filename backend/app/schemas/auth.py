from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.user import UserOut

PublicRole = Literal["comprador", "productor"]


class RegisterRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    name: str = Field(..., min_length=2, max_length=160)
    organization: str = Field(default="", max_length=200)
    role: PublicRole = "comprador"
    province: str = Field(default="Santo Domingo", min_length=2, max_length=80)
    phone: str = Field(default="+1 (809) 555-0190", max_length=40)
    saved_address: str = Field(default="", alias="savedAddress", max_length=400)
    document_id: str = Field(default="", alias="documentId", max_length=40)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(..., alias="refreshToken", min_length=10)

    model_config = ConfigDict(populate_by_name=True)


class TokenResponse(BaseModel):
    access_token: str = Field(..., alias="accessToken")
    refresh_token: str = Field(..., alias="refreshToken")
    token_type: str = Field(default="bearer", alias="tokenType")
    user: UserOut

    model_config = ConfigDict(populate_by_name=True)
