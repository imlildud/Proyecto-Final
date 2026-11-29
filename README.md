# Catálogo de productos PERN (Unidad 4)

Aplicación para consultar, crear, editar y eliminar productos.
React (Vite) + Express + PostgreSQL. Datos ficticios.

## Requisitos
- Node.js 18+ y npm
- Docker Desktop (para el PostgreSQL local)

## Arranque en local (desarrollo)

1. **Base de datos** (desde la raíz del proyecto):
   ```bash
   docker compose up -d
   ```
   PostgreSQL queda en `localhost:5433` y pgAdmin en http://localhost:8081.

2. **Backend**:
   ```bash
   cd backend
   cp .env.example .env      # en Windows: copy .env.example .env
   npm install
   npm run db:init           # crea la tabla products y 2 productos de ejemplo
   npm run dev               # API en http://localhost:5000
   ```

3. **Frontend** (otra terminal):
   ```bash
   cd frontend
   npm install
   npm run dev               # http://localhost:5173
   ```

## Variables de entorno (backend/.env)
| Variable | Descripción |
|---|---|
| PORT | Puerto de la API (5000). Render y Railway lo asignan solos |
| DATABASE_URL | Cadena de conexión a PostgreSQL (local o Neon con `?sslmode=require`) |
| CLIENT_URL | Origen de React permitido por CORS en desarrollo (http://localhost:5173) |
| READ_ONLY | `true` = solo consulta: la API responde 403 a POST/PUT/DELETE y React oculta los botones de escritura. En local déjalo en `false` |

El frontend solo necesita `VITE_API_URL` si la API se sirve desde otra URL distinta a la del catálogo. Con el despliegue de un solo servicio (el que usamos) no se define.

## Endpoints
| Método | Ruta | Respuesta |
|---|---|---|
| GET | /api/products | 200 `{ "success": true, "data": [ {id, name, price, image} ] }` (lista vacía si no hay productos) |
| GET | /api/products/:id | 200 con el producto, 404 si no existe |
| POST | /api/products | 201 con el producto creado, 400 si los datos no son válidos |
| PUT | /api/products/:id | 200 con el producto editado, 400 datos inválidos, 404 si no existe |
| DELETE | /api/products/:id | 200 si se eliminó, 404 si no existe |
| GET | /api/health | 200 si la API llega a PostgreSQL, 503 si no |
| GET | /api/config | 200 `{ "data": { "readOnly": true/false } }` |

Con `READ_ONLY=true`, POST, PUT y DELETE responden `403`.

## Pruebas
```bash
cd backend
npm test
```
Usan Jest + Supertest contra el PostgreSQL local, así que el contenedor de Docker debe estar arriba y `READ_ONLY` en `false`. **No apuntes `DATABASE_URL` a Neon al correr las pruebas**: crean y borran productos.

## Probar la versión de producción en local
Desde la raíz del proyecto:
```bash
npm run build             # instala y compila el frontend (frontend/dist) e instala el backend
cd backend
npm start                 # http://localhost:5000 sirve React y la API juntos
```

## Despliegue (Neon + Render)
Resumen: la base vive en Neon, y un solo servicio web en Render compila React y lo sirve desde Express junto con la API.

| Ajuste en Render | Valor |
|---|---|
| Build Command | `npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Variables | `DATABASE_URL` (la de Neon) y `READ_ONLY=true` |

Los pasos completos y el checklist de evidencia están en [docs/entrega-5.md](docs/entrega-5.md).
