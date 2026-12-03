import random

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserOut, UserUpdateRequest
from app.services.notification_service import NotificationService


class AuthService:
    @staticmethod
    def user_to_schema(user: User) -> UserOut:
        return UserOut(
            id=user.id,
            email=user.email,
            name=user.name,
            organization=user.organization,
            role=user.role,  # type: ignore[arg-type]
            province=user.province,
            phone=user.phone,
            jadCode=user.jad_code,
            verified=user.verified,
            isActive=user.is_active,
            savedAddress=user.saved_address,
            documentId=user.document_id,
            profileImageUrl=user.profile_image_url,
        )

    @staticmethod
    def _build_tokens(user: User) -> TokenResponse:
        access = create_access_token(subject=user.id, role=user.role)
        refresh = create_refresh_token(subject=user.id, role=user.role)
        return TokenResponse(
            accessToken=access,
            refreshToken=refresh,
            tokenType="bearer",
            user=AuthService.user_to_schema(user),
        )

    @staticmethod
    def register(db: Session, payload: RegisterRequest) -> TokenResponse:
        normalized_email = payload.email.lower().strip()
        if UserRepository.get_by_email(db, normalized_email):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ya existe una cuenta registrada con este correo electrónico.",
            )

        org = payload.organization.strip() or (
            f"Finca {payload.name.strip()}"
            if payload.role == "productor"
            else f"Comercializadora {payload.province}"
        )
        address = (
            payload.saved_address.strip()
            or f"Centro Comercial / Mercado Municipal · {payload.province}"
        )

        user = User(
            email=normalized_email,
            password_hash=hash_password(payload.password),
            name=payload.name.strip(),
            organization=org,
            role=payload.role,
            province=payload.province,
            phone=payload.phone.strip() or "+1 (809) 555-0190",
            jad_code=f"DMM-{random.randint(1000, 9999)}",
            verified=payload.role == "comprador",
            is_active=True,
            saved_address=address,
            document_id=payload.document_id.strip(),
        )
        UserRepository.save(db, user)
        NotificationService.create(
            db,
            user_id=user.id,
            title="Bienvenido a De Mano en Mano",
            body="Tu cuenta quedó configurada. Ya puedes negociar cosechas directas en RD$.",
            category="sistema",
        )
        return AuthService._build_tokens(user)

    @staticmethod
    def login(db: Session, payload: LoginRequest) -> TokenResponse:
        normalized_email = payload.email.lower().strip()
        user = UserRepository.get_by_email(db, normalized_email)
        if not user or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Correo electrónico o contraseña incorrectos.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Tu cuenta está suspendida. Contacta al administrador.",
            )
        return AuthService._build_tokens(user)

    @staticmethod
    def refresh(db: Session, refresh_token: str) -> TokenResponse:
        decoded = decode_token(refresh_token, expected_type="refresh")
        if not decoded:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token inválido o expirado.",
            )
        user = UserRepository.get_by_id(db, str(decoded["sub"]))
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Usuario inválido o suspendido.",
            )
        return AuthService._build_tokens(user)

    @staticmethod
    def update_profile(
        db: Session, user: User, payload: UserUpdateRequest
    ) -> UserOut:
        if payload.name is not None:
            user.name = payload.name.strip()
        if payload.organization is not None:
            user.organization = payload.organization.strip()
        if payload.role is not None and user.role != "admin":
            user.role = payload.role
        if payload.province is not None:
            user.province = payload.province
        if payload.phone is not None:
            user.phone = payload.phone.strip()
        if payload.saved_address is not None:
            user.saved_address = payload.saved_address.strip()
        if payload.document_id is not None:
            user.document_id = payload.document_id.strip()

        UserRepository.save(db, user)
        return AuthService.user_to_schema(user)
