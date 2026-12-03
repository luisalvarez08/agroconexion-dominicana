# De Mano en Mano — Plataforma Agrícola Multiplataforma

**De Mano en Mano** conecta directamente a agricultores, productores, cooperativas y comerciantes de República Dominicana desde una única base de código **React + TypeScript + Tailwind CSS + Vite**, respaldada por una API REST en **Python + FastAPI + SQLAlchemy + Alembic + PostgreSQL**, lista como **PWA instalable** y empaquetada con **Capacitor** para **Android** e **iOS/iPadOS**.

---

## Arquitectura del Proyecto

```
.
├── src/                        # Frontend unificado (React 19 + TS + Vite + Tailwind + React Router)
│   ├── components/             # Vistas Mercado, Pedidos, Vender, Mensajes, Perfil, Admin, Offline
│   ├── hooks/                  # usePWAInstall, useOnlineStatus (Web + Capacitor Network)
│   ├── services/               # apiClient (JWT en memoria) y marketplaceApi (/api/v1/*)
│   └── utils/                  # Agrupación multiproveedor y cálculo de flete por km en RD
├── public/                     # Iconos PWA/móvil (192, 512, maskable, apple-touch-icon) y logo oficial
├── backend/                    # API REST modular FastAPI
│   ├── app/
│   │   ├── core/               # config.py, security.py (Argon2 + JWT), database.py (SQLAlchemy 2.0)
│   │   ├── models/             # User, Product, Order, OrderItem, RouteIncident, NegotiationThread, ChatMessage, Notification
│   │   ├── schemas/            # Validación Pydantic v2
│   │   ├── repositories/       # Consultas parametrizadas SQLAlchemy
│   │   ├── services/           # Lógica de negocio, checkout multiproveedor y alertas de ruta
│   │   ├── dependencies/       # get_current_user, require_roles (RBAC)
│   │   ├── routers/            # /api/v1/{auth,users,products,orders,messages,notifications,admin}
│   │   ├── seed.py             # Carga idempotente inicial para desarrollo
│   │   └── main.py             # Aplicación FastAPI + Swagger (/docs) + CORS + cabeceras de seguridad
│   ├── alembic/                # Migraciones de PostgreSQL (0001_initial_schema.py)
│   └── tests/                  # Pruebas de integración con pytest + TestClient
├── android/                    # Proyecto nativo Capacitor para Android Studio / Google Play
├── ios/                        # Proyecto nativo Capacitor para Xcode / Apple App Store
├── capacitor.config.json       # Configuración móvil (do.demanoenmano.app)
├── vite.config.ts              # Build Vite + PWA (Workbox NetworkOnly en /api/) + proxy /api
└── DEPLOYMENT.md               # Guía de despliegue en producción (Web, FastAPI, PostgreSQL, Stores)
```

---

## Requisitos Previos

- **Node.js 22+** y **npm** (o **bun**)
- **Python 3.11+** y `pip`
- **PostgreSQL 15+**
- Para compilación móvil nativa: **Android Studio** (Android) y **Xcode** en macOS (iOS)

---

## Instalación y Ejecución Local

### 1. Base de Datos PostgreSQL y Backend FastAPI

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate  # En Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edita backend/.env con tu DATABASE_URL real de PostgreSQL y genera JWT_SECRET_KEY:
# openssl rand -hex 32
```

Ejecuta las migraciones de Alembic e inicia el servidor API en `http://127.0.0.1:8000`:

```bash
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Documentación interactiva Swagger: `http://127.0.0.1:8000/docs`
- Verificación de salud: `http://127.0.0.1:8000/health`

### 2. Pruebas Automatizadas del Backend

```bash
cd backend
pytest -v
```

### 3. Frontend Web y PWA

En la raíz del proyecto:

```bash
cp .env.example .env
npm install
npm run dev
```

La aplicación web estará disponible en `http://localhost:3000` con proxy automático `/api -> http://127.0.0.1:8000`.

### 4. Sincronización Móvil con Capacitor (Android / iOS)

```bash
# Construye dist/ (incluyendo Service Worker y assets) y sincroniza proyectos nativos
npm run cap:sync

# Abrir en Android Studio (Windows, macOS o Linux)
npm run cap:android

# Abrir en Xcode (macOS)
npm run cap:ios
```

> **Nota para dispositivos físicos / tiendas:** antes de compilar `npm run cap:sync` para Android o iOS en producción, configura `VITE_API_URL=https://api.tudominio.com/api/v1` en `.env` para que la app móvil se conecte por HTTPS a tu servidor FastAPI.

---

## Seguridad Implementada

- Contraseñas cifradas con **Argon2** (y compatibilidad bcrypt) mediante `passlib`.
- Autenticación **JWT** (`accessToken` + `refreshToken`) conservados **únicamente en memoria** en el cliente web (nunca en `localStorage` ni `sessionStorage`).
- Control de permisos basado en roles (`comprador`, `productor`, `admin`) y verificación de propiedad en cada modificación de lotes, pedidos, mensajes y notificaciones.
- Consultas parametrizadas mediante **SQLAlchemy 2.0 ORM** (protección contra inyección SQL).
- Limitación de tasa en `/api/v1/auth/*`, CORS restringido a orígenes explícitos y estrategia PWA `NetworkOnly` para `/api/*` para no exponer respuestas privadas en caché.
