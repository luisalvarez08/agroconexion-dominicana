# De Mano en Mano — Diagnóstico de Arquitectura y Plan de Migración Multiplataforma

Transformar la aplicación actual **De Mano en Mano** en una plataforma multiplataforma (Web, PWA instalable, Android e iOS con Capacitor) respaldada por una API REST modular en **Python + FastAPI** y base de datos **PostgreSQL** con migraciones en **Alembic**, conservando intacta su identidad visual, diseño, paleta de alto contraste y funcionalidades actuales.

---

## Decisiones Críticas y Hallazgos del Entorno

> [!IMPORTANT]
> **Hallazgo sobre PostgreSQL y el entorno de ejecución actual:**
> 1. **No existe una base de datos PostgreSQL conectada actualmente.** El proyecto opera al 100 % en el navegador mediante `localStorage` y arreglos iniciales en memoria; no hay variables `SQL_*` ni `DATABASE_URL` configuradas.
> 2. **Entorno de vista previa vs. Python/Móvil:** El contenedor actual de desarrollo ejecuta Node.js/Vite en el puerto `3000` y no dispone de `pip3`, servidor PostgreSQL local ni SDKs nativos (Android Studio / Xcode).

- **Estrategia de compatibilidad recomendada**:
  - Construir la estructura completa del backend **FastAPI + SQLAlchemy + Alembic + tests** lista para ejecutarse con PostgreSQL real (local o en la nube), junto con la capa cliente **API REST + JWT** en el frontend con manejo explícito de estados de carga/error.
  - Si deseas ejecutar PostgreSQL en vivo dentro de esta misma vista previa, será necesario aprobar el aprovisionamiento de Cloud SQL PostgreSQL cuando lleguemos a la etapa de base de datos, o bien conectar tu instancia PostgreSQL administrada mediante variables de entorno.
- **Preservación de identidad y funciones**: Se mantendrá exactamente el tema actual (`#1B3A6B`, `#002452`, `#0284C7`, `#EA580C`, `#16A34A`, `#F8FAFC`, `#FFFFFF`, `#E2E8F0`, `#0F172A`, `#44474F`, tipografía **Inter** con números tabulares) y las pantallas existentes, agregando únicamente los controles solicitados (instalación PWA, indicador de red/offline, rutas con React Router, notificaciones persistentes y vista administrativa).

---

## 1. Diagnóstico del Proyecto Actual

### Estado de Módulos, Tecnologías y Persistencia

- **Stack instalado actualmente**: React `19.0.1`, React DOM `19.0.1`, TypeScript `7.0.2`, Vite `8.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/vite`), `lucide-react`, `motion`, `recharts`, además de paquetes de servidor Node (`express`, `tsx`, `dotenv`) declarados en dependencias pero sin uso activo.
- **Tecnologías solicitadas aún ausentes**: `react-router-dom`, `vite-plugin-pwa` (y Workbox), `@capacitor/core` / `@capacitor/cli` / `@capacitor/android` / `@capacitor/ios`, y todo el ecosistema Python (`fastapi`, `uvicorn`, `sqlalchemy`, `alembic`, `pydantic`, `passlib`/`argon2`, `python-jose`/JWT, `psycopg`/`asyncpg`).
- **Estado de PostgreSQL**: **No conectado.** No existen esquemas SQL, modelos ORM, archivos de migración ni archivo de servidor activo; el almacenamiento reside en la clave de navegador `agroconexion_rd_state_v1`.

### Funcionalidades Existentes Verificadas (A Conservar)

1. **Autenticación local (`AuthScreen` y cierre de sesión en Perfil)**: Inicio de sesión, registro con selección de rol (`comprador` / `productor`) y 31 provincias de República Dominicana, más accesos rápidos de demostración.
2. **Mercado y Catálogo (`MercadoView` y `LotDetailModal`)**: Banner de búsqueda, filtros por categoría, provincia, disponibilidad y ordenamiento; tarjetas con precio en `RD$`, inventario, opciones de camión/flete, compra directa y envío de ofertas.
3. **Carrito Multiproductor (`CartDrawer` y agrupación logística)**: Pantalla única que agrupa lotes por productor, calcula distancia estimada en km entre provincias dominicanas, permite elegir camión del productor (flete por km o a negociar) o retiro en finca por el comprador, y genera un pedido independiente por cada finca al confirmar.
4. **Ruta de Pedidos y Percances (`PedidosView`)**: Seguimiento visual en 3 etapas (`En Proceso` → `En Camino` → `Entregado`), comprobante imprimible y alertas en vivo de percances en carretera.
5. **Gestión de Productor (`VenderView`)**: Publicación y edición de cosechas, configuración de camión/flete por km o negociable, ajuste rápido de inventario, despacho de pedidos recibidos y reporte/resolución de percances en ruta.
6. **Mensajería y Negociación (`MensajesView`)**: Hilos por lote con envío de mensajes y contraofertas que generan pedidos al aceptarse.
7. **Perfil y Precios de Referencia (`PerfilView`)**: Cambio de rol comprador/productor, edición de datos de entrega y tabla de precios de referencia en finca.

### Problemas de Arquitectura Detectados

1. **Sin separación Frontend–Backend ni seguridad real**: No hay verificación de contraseñas con hash, tokens JWT ni control de acceso basado en roles en servidor; la sesión es solo un booleano en `localStorage`.
2. **Datos y relaciones no normalizados**: Los lotes, pedidos y chats viven como objetos JSON aislados en memoria del navegador; no existen claves foráneas ni integridad transaccional al descontar inventario o crear pedidos divididos por productor.
3. **Navegación sin URLs reales**: Toda la navegación usa estado interno (`activeTab`), lo que impide enlaces profundos, historial del navegador (`Atrás`/`Adelante`) y rutas protegidas por rol (como el panel administrativo).
4. **Sin capacidades PWA ni empaquetado móvil**: No hay manifiesto web, iconos PNG (`192x192`, `512x512`, `apple-touch-icon`), Service Worker ni pantalla sin conexión, ni configuración Capacitor para Android/iOS.
5. **Dependencia de simulación en respuestas de chat**: Las respuestas de productores usan temporizadores en el cliente en lugar de persistencia real compartida entre usuarios.

---

## 2. Experiencia de Usuario y Diseño Visual

- **Identidad visual preservada al 100 %**: Se mantiene la barra superior azul marino (`#1B3A6B` con borde `#002452`, texto `#FFFFFF` y activo `#93CCFF`), el banner con degradado `#1B3A6B` → `#002452`, el lienzo `#F8FAFC`, tarjetas `#FFFFFF`, bordes `#E2E8F0`, texto `#0F172A`, secundario `#44474F`, CTA naranja `#EA580C` (hover `#C2410C`), éxito `#16A34A` (`#DCFCE7` / `#15803D`) y tipografía **Inter** con `tabular-nums`.
- **Navegación multiplataforma y responsive**:
  - Rutas limpias con React Router (`/`, `/mercado`, `/pedidos`, `/vender`, `/mensajes`, `/perfil`, `/admin`, `/login`, `/offline`) manteniendo la barra superior en escritorio/tablet y la barra inferior táctil (`>= 48px`) en móviles.
  - Botón discreto de instalación PWA (`Instalar App` en Chrome/Edge/Android y guía guiada en Safari iOS) integrado sin romper la estructura de tres zonas del encabezado ni saturar la interfaz.
  - Indicador no intrusivo de conectividad cuando el usuario pierde conexión y pantalla dedicada de modo sin conexión para rutas no cacheadas.

---

## 3. Decisiones Técnicas y Compromisos de Arquitectura

- **Backend modular en Python (FastAPI + SQLAlchemy + Alembic)**:
  - *Enfoque elegido*: Arquitectura en capas (`routers` → `services` → `repositories` → `models` / `schemas`) bajo `/api/v1/*`, autenticación JWT (access + refresh tokens) con hashing seguro (`argon2`/`bcrypt` vía `passlib`), validación estricta con Pydantic v2, documentación automática OpenAPI/Swagger (`/docs`), limitación de solicitudes y CORS restringido por variables de entorno.
  - *Por qué*: Cumple el requerimiento exacto de escalabilidad, tipado y separación de responsabilidades entre web, PWA y apps móviles.
- **Estrategia de caché PWA segura**:
  - *Enfoque elegido*: `vite-plugin-pwa` cacheando únicamente el *App Shell* (JS, CSS, fuentes, iconos e imágenes públicas). Las respuestas privadas de `/api/v1/*` (tokens, pedidos, chats, datos personales) quedan explícitamente fuera del caché público (`NetworkOnly`).
  - *Por qué*: Evita fugas de datos sensibles en dispositivos compartidos y mantiene una experiencia instalable rápida y confiable.
- **Cliente HTTP tipado con respaldo controlado**:
  - *Enfoque elegido*: Capa cliente unificada (`apiClient`) con inyección automática de `Authorization: Bearer`, manejo de expiración de sesión (`401`) y errores claros en español en la UI.

---

## 4. Arquitectura Objetivo y Plan de Migración por Etapas

### Diagrama de Arquitectura Multiplataforma

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    CLIENTE ÚNICO (React + TypeScript + Vite)            │
│  Web Desktop/Tablet · PWA Standalone (SW + Manifest) · Capacitor Mobile │
│                                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ React Router │  │ Vistas UI    │  │ Servicio API │  │ Estado Red  │  │
│  │ Rutas & Roles│  │ Conservadas  │  │ REST + JWT   │  │ + PWA Hook  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └─────────────┘  │
└─────────┼─────────────────┼─────────────────┼───────────────────────────┘
          └─────────────────┴─────────────────┘ (HTTPS / CORS / Bearer JWT)
                                              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                  BACKEND MODULAR PYTHON (FastAPI /api/v1)               │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │ Routers: /auth · /users · /products · /orders · /messages · /admin│  │
│  └───────────────────────────────┬───────────────────────────────────┘  │
│                                  ▼                                      │
│  ┌──────────────────────┐   ┌───────────────────────┐   ┌────────────┐  │
│  │ Services (Reglas     │   │ Core (JWT, Hashing,   │   │ Alembic    │  │
│  │ negocio, flete, roles│   │ Config, Rate Limit)   │   │ Migraciones│  │
│  └──────────┬───────────┘   └───────────────────────┘   └─────┬──────┘  │
│             ▼                                                 │         │
│  ┌──────────────────────┐                                     │         │
│  │ Repositories + ORM   │                                     │         │
│  │ (SQLAlchemy 2.0)     │                                     │         │
│  └──────────┬───────────┘                                     │         │
└─────────────┼─────────────────────────────────────────────────┼─────────┘
              ▼                                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                            POSTGRESQL                                   │
│  users · producer_profiles · merchant_profiles · products · orders ·    │
│  order_items · route_incidents · threads · messages · notifications     │
└─────────────────────────────────────────────────────────────────────────┘
```

### Modelo Relacional Inicial para PostgreSQL

- `users`: credenciales con hash seguro, correo único, teléfono, rol (`comprador` | `productor` | `admin`), provincia y estado de verificación.
- `products`: lotes agrícolas vinculados a `users` (productor), categoría, provincia/municipio, precio `RD$`, unidad, stock disponible, pedido mínimo, estado, modalidad de camión, tarifa de flete por km y URL de imagen.
- `orders` y `order_items`: pedidos independientes por productor vinculados a comprador y productos, etapa (`En Proceso`, `En Camino`, `Entregado`), método de entrega/flete, destino, método de pago y total.
- `route_incidents`: incidencias en ruta vinculadas a `orders` (`1:1` o `1:N`) con título, detalle, ubicación, retraso estimado y estado resuelto.
- `threads` y `messages`: hilos de negociación por lote entre comprador y productor con ofertas de precio/volumen y estado de aceptación.
- `notifications`: alertas persistentes por usuario (nuevo pedido, oferta recibida, cambio de ruta, percance en carretera).

### Plan de Implementación Paso a Paso (Una Etapa a la Vez)

1. **Etapa 1 — Base de Backend FastAPI + Esquema PostgreSQL + Alembic**:
   - Crear la estructura modular `backend/app/` (`core`, `models`, `schemas`, `repositories`, `services`, `routers`, `dependencies`), migración inicial Alembic con todas las tablas y relaciones, script de datos iniciales idempotente, `requirements.txt`, `.env.example` y pruebas `pytest` para autenticación y endpoints clave.
2. **Etapa 2 — Enrutamiento React Router, Seguridad JWT y Conexión Frontend ↔ API REST**:
   - Integrar `react-router-dom` conservando exactamente el diseño actual, añadir servicio API tipado con JWT, conectar login/registro, catálogo, carrito multiproductor, pedidos/ruta/percances, ventas, mensajería, notificaciones y añadir la vista de **Panel Administrativo** para rol `admin`.
3. **Etapa 3 — Conversión a PWA Instalable**:
   - Configurar `vite-plugin-pwa`, generar iconos PNG (`192x192`, `512x512`, `maskable`, `apple-touch-icon`), manifest completo (`short_name <= 12` caracteres), estrategia Workbox sin cachear endpoints privados, componente de instalación en UI, indicador de conexión y vista offline.
4. **Etapa 4 — Preparación Multiplataforma con Capacitor (Android e iOS)**:
   - Configurar Capacitor (`capacitor.config.ts`, scripts de sincronización, iconos y splash, permisos mínimos, política de red HTTPS y compatibilidad de navegación móvil) junto con la documentación completa de instalación, ejecución local y despliegue en producción.

---

**¿Deseas aprobar este plan para comenzar de inmediato con la Etapa 1 (Backend FastAPI + PostgreSQL + Alembic)?**
