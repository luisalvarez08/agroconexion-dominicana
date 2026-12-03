# Guía de Despliegue en Producción — De Mano en Mano

Esta arquitectura permite que **De Mano en Mano** opere 24/7 en la nube sin depender de una computadora personal encendida, compartiendo una única base de datos **PostgreSQL** entre navegadores web, PWA, Android e iOS.

---

## 1. Base de Datos PostgreSQL Administrada

1. Crea una instancia **PostgreSQL 15+** en un servicio administrado (Cloud SQL, Neon, Supabase, RDS o Railway).
2. Habilita conexiones SSL obligatorias (`?sslmode=require`).
3. Configura **copias de seguridad automáticas diarias** (snapshots con retención mínima de 7 a 30 días) y prueba periódicamente la restauración en un entorno de staging.
4. Ejecuta las migraciones desde CI/CD o antes de iniciar la nueva versión del backend:
   ```bash
   cd backend
   alembic upgrade head
   ```

---

## 2. Backend Python FastAPI (HTTPS)

El archivo `backend/Dockerfile` está listo para desplegarse en Cloud Run, Fly.io, Render, Railway o un VPS con Nginx/Caddy y TLS automático.

### Variables de Entorno Obligatorias en Producción

```env
APP_ENV=production
DEBUG=false
DATABASE_URL=postgresql+psycopg://USUARIO:CLAVE_SEGURA@HOST_POSTGRES:5432/demanoenmano?sslmode=require
JWT_SECRET_KEY=<valor generado con: openssl rand -hex 32>
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
CORS_ORIGINS=https://app.demanoenmano.do,https://demanoenmano.do,capacitor://localhost,https://localhost
AUTH_RATE_LIMIT_PER_MINUTE=20
```

### Despliegue con Docker

```bash
cd backend
docker build -t demanoenmano-api .
docker run -d -p 8000:8000 --env-file .env demanoenmano-api
```

### Monitoreo y Registros

- Configura un health check HTTP hacia `GET /health` cada 30 segundos.
- Redirige `stdout`/`stderr` de `uvicorn` al sistema de logs de tu proveedor (Cloud Logging, Datadog o journald) y habilita alertas sobre errores `5xx` y picos de `429`.

---

## 3. Frontend Web + PWA (Hosting Estático HTTPS)

1. Configura la variable de entorno en build:
   ```env
   VITE_API_URL=https://api.demanoenmano.do/api/v1
   ```
2. Ejecuta `npm run build` para generar la carpeta `dist/` con `manifest.webmanifest`, `sw.js` e iconos.
3. Publica `dist/` en Cloudflare Pages, Vercel, Netlify, Firebase Hosting o Nginx.
4. **Regla importante de SPA (React Router):** configura la regla de rewrite para redirigir cualquier ruta desconocida hacia `/index.html` con estado `200`, permitiendo navegar directamente a `/mercado`, `/pedidos`, `/vender`, `/mensajes`, `/perfil` o `/admin`.
5. Asegúrate de servir `sw.js` sin caché agresiva (`Cache-Control: no-cache`) y forzar redirección HTTP → HTTPS con dominio propio.

---

## 4. Publicación Móvil (Google Play Store y Apple App Store)

1. Asegura que `VITE_API_URL` apunte al dominio HTTPS público de tu backend FastAPI.
2. Ejecuta:
   ```bash
   npm run cap:sync
   ```
3. **Android (Google Play Store):**
   - Abre el proyecto con `npm run cap:android`.
   - En `android/app/src/main/AndroidManifest.xml`, confirma los permisos `INTERNET` y `ACCESS_NETWORK_STATE`.
   - Configura tu keystore de firma en `Build -> Generate Signed Bundle / APK -> Android App Bundle (.aab)`.
   - Sube el `.aab` a Google Play Console y completa la ficha de tienda con los iconos oficiales de De Mano en Mano.
4. **iOS / iPadOS (Apple App Store):**
   - Abre el proyecto en macOS con `npm run cap:ios`.
   - Configura tu Team y Bundle Identifier (`do.demanoenmano.app`) en **Signing & Capabilities**.
   - Si agregas subida de fotos desde cámara/galería nativa, añade `NSCameraUsageDescription` y `NSPhotoLibraryUsageDescription` en `ios/App/App/Info.plist`.
   - Genera el archivo con `Product -> Archive` y súbelo a App Store Connect mediante Transporter o Xcode Organizer.
