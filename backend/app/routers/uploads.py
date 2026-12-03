import secrets
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.user import UserOut
from app.services.auth_service import AuthService

router = APIRouter(prefix="/uploads", tags=["Archivos"])

# Carpeta donde se guardan las fotos de perfil. Se crea automáticamente.
UPLOAD_DIR = Path(__file__).resolve().parents[3] / "media" / "profiles"

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post(
    "/profile-image",
    response_model=UserOut,
    summary="Subir foto de perfil del usuario autenticado (comprador o productor)",
)
async def upload_profile_image(
    file: UploadFile,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserOut:
    # Validación de tipo de contenido declarado y de extensión real.
    ext = Path(file.filename or "").suffix.lower()
    if file.content_type not in ALLOWED_CONTENT_TYPES or ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Solo se permiten imágenes JPG, PNG o WEBP.",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El archivo está vacío.",
        )
    if len(data) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="La imagen no debe superar los 5 MB.",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{current_user.id}-{secrets.token_hex(8)}{ext}"
    (UPLOAD_DIR / filename).write_bytes(data)

    # URL relativa que el frontend puede mostrar directamente
    # (en desarrollo la sirve el reverse proxy; en producción, Nginx/CDN).
    current_user.profile_image_url = f"/media/profiles/{filename}"
    UserRepository.save(db, current_user)
    return AuthService.user_to_schema(current_user)
