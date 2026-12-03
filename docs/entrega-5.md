# Entrega 5 — HU05: despliegue separado en Render

## Arquitectura
Se publican dos servicios y una base de datos:

- **Frontend (Static Site):** archivos de React/Vite.
- **Backend (Web Service):** Express y sus rutas `/api/...`.
- **PostgreSQL:** Neon; el backend se conecta usando `DATABASE_URL`.

El API no es un tercer servicio: forma parte del backend.

## 1. Base de datos en Neon
1. Crea un proyecto en Neon y copia la cadena de conexión (`DATABASE_URL`).
2. En desarrollo local, ejecuta `npm run db:init` desde `backend`; Sequelize crea
   las tablas definidas en `backend/src/models/` y agrega productos de ejemplo si
   la tabla está vacía.
3. En Render, agrega `DATABASE_URL` al servicio backend. No guardes esa cadena en
   GitHub ni en archivos compartidos.

## 2. Backend en Render
1. Crea un **Web Service** conectado al repositorio y rama del proyecto.
2. Configura:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Agrega estas variables:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | Cadena de conexión de Neon |
| `CLIENT_URL` | URL exacta del Static Site del frontend |
| `SESSION_SECRET` | Secreto aleatorio, largo y privado |
| `NODE_ENV` | `production` para habilitar cookies seguras entre orígenes |
| `READ_ONLY` | `false` para habilitar CRUD; `true` para solo consulta |
| `ADMIN_EMAIL` | Correo para crear el primer administrador (opcional) |
| `ADMIN_PASSWORD` | Contraseña fuerte para ese administrador (opcional) |

Render proporciona `PORT`; no lo configures manualmente.

## 3. Frontend en Render
1. Crea un **Static Site** conectado al mismo repositorio y rama.
2. Configura:
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Publish Directory: `dist`
3. Agrega la variable de compilación `VITE_API_URL` con la URL pública del
   Web Service del backend, sin `/api` al final.
4. Agrega una regla de rewrite `/*` → `/index.html` para recargas en rutas de
   React.
5. Copia la URL pública del Static Site a `CLIENT_URL` en el backend. Guarda los
   cambios y vuelve a desplegar ambos servicios.

El frontend envía cookies de sesión entre orígenes. En producción, el backend
usa cookies `SameSite=None; Secure` y CORS solo permite el origen indicado en
`CLIENT_URL`. Para evitar bloqueos de cookies de terceros en algunos
navegadores, es preferible usar dominios propios para el frontend y el API.

## 4. Comprobaciones
1. `https://<backend>.onrender.com/api/health` responde estado `ok`.
2. El Static Site carga los productos desde el backend.
3. Inicia sesión con la cuenta administradora y prueba crear, editar y eliminar.
4. Sin sesión, las escrituras deben responder `401`; con rol visitante,
   `403`; con `READ_ONLY=true`, todas las escrituras responden `403`.
5. En desarrollo, ejecuta las pruebas desde `backend` con Docker/PostgreSQL
   local. No apuntes las pruebas a la base Neon de producción.

## Evidencia
- [ ] Captura del Web Service backend en estado Live con comandos y `/api/health`.
- [ ] Captura del Static Site cargado desde su URL pública.
- [ ] Captura de las variables de entorno sin mostrar sus valores secretos.
- [ ] Evidencia de CRUD y permisos.
- [ ] `npm test` finalizado correctamente.
- [ ] Enlace al PR y commit integrado en el tablero del curso.
