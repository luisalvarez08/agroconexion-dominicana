from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from pathlib import Path

from app.routers import (
    admin,
    auth,
    messages,
    notifications,
    orders,
    products,
    uploads,
    users,
)
from app.seed import seed_database_if_empty

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    # En producción (Railway/Render) Alembic aplica las migraciones desde el
    # Dockerfile; aquí solo llenamos datos demo si la base está vacía.
    if settings.app_env != "production":
        Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
    except Exception:
        import logging

        logging.getLogger(__name__).exception("Seed inicial falló; se continúa sin datos demo")
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API REST oficial de De Mano en Mano Marketplace Agrícola (República Dominicana)",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    if request.method == "OPTIONS":
        response = JSONResponse({"status": "ok"})
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "*"
        response.headers["Access-Control-Allow-Headers"] = "*"
        return response
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/health", tags=["Sistema"])
def health_check():
    return JSONResponse({"status": "ok", "service": settings.app_name})


api_prefix = settings.api_v1_prefix
app.include_router(auth.router, prefix=api_prefix)
app.include_router(users.router, prefix=api_prefix)
app.include_router(products.router, prefix=api_prefix)
app.include_router(orders.router, prefix=api_prefix)
app.include_router(messages.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(uploads.router, prefix=api_prefix)
app.include_router(admin.router, prefix=api_prefix)

# Sirve las fotos de perfil subidas (media/profiles/*).
_media_dir = Path(__file__).resolve().parents[2] / "media"
_media_dir.mkdir(parents=True, exist_ok=True)
app.mount("/media", StaticFiles(directory=str(_media_dir)), name="media")

# Sirve el frontend React compilado (dist/) cuando se despliega todo en un
# mismo contenedor, p. ej. Railway con el Dockerfile raíz.
# Usa /img/, /assets/ y cualquier ruta de React Router.
_dist_dir = Path(__file__).resolve().parents[2] / "dist"
if _dist_dir.is_dir():
    app.mount("/assets", StaticFiles(directory=str(_dist_dir / "assets")), name="assets")
    app.mount("/img", StaticFiles(directory=str(_dist_dir / "img")), name="img")

    from fastapi.responses import FileResponse

    _index_html = _dist_dir / "index.html"

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa_fallback(full_path: str):
        candidate = _dist_dir / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_index_html)
