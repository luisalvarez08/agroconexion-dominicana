from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_roles
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.user import UserOut, UserUpdateRequest, UserVerifyRequest
from app.services.auth_service import AuthService

router = APIRouter(prefix="/users", tags=["Usuarios"])

REFERENCE_PRICES = [
    {
        "product": "Plátano Verde Barahonero",
        "unit": "Racimo (50 uds)",
        "region": "Barahona / Sur",
        "priceRD": 1450,
        "deltaPercent": -3.2,
    },
    {
        "product": "Arroz Selecto Tipo A",
        "unit": "Saco (100 lb)",
        "region": "La Vega / Cibao",
        "priceRD": 3150,
        "deltaPercent": 1.4,
    },
    {
        "product": "Aguacate Semil 34",
        "unit": "Caja (45 lb)",
        "region": "Azua / San Cristóbal",
        "priceRD": 2150,
        "deltaPercent": 2.1,
    },
    {
        "product": "Cacao Orgánico Fermentado",
        "unit": "Quintal (100 lb)",
        "region": "Duarte / Nordeste",
        "priceRD": 9400,
        "deltaPercent": 4.8,
    },
]


@router.get("/me", response_model=UserOut, summary="Perfil actual")
def read_profile(current_user: User = Depends(get_current_user)) -> UserOut:
    return AuthService.user_to_schema(current_user)


@router.patch("/me", response_model=UserOut, summary="Actualizar perfil actual")
def update_profile(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    return AuthService.update_profile(db, current_user, payload)


@router.get(
    "/reference-prices",
    summary="Precios de referencia en finca en RD$",
)
def get_reference_prices():
    return REFERENCE_PRICES


@router.get(
    "/",
    response_model=List[UserOut],
    summary="Listar usuarios (solo administradores)",
)
def list_users(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> List[UserOut]:
    return [AuthService.user_to_schema(u) for u in UserRepository.list_all(db)]


@router.patch(
    "/{user_id}/verify",
    response_model=UserOut,
    summary="Verificar o suspender usuario (solo administradores)",
)
def verify_or_toggle_user(
    user_id: str,
    payload: UserVerifyRequest,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserOut:
    user = UserRepository.get_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado."
        )
    user.verified = payload.verified
    if payload.is_active is not None:
        user.is_active = payload.is_active
    UserRepository.save(db, user)
    return AuthService.user_to_schema(user)
