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
   npm run db:init           # crea las tablas desde los modelos Sequelize y carga ejemplos
   npm run dev               # API en http://localhost:5000
   ```

3. **Frontend** (otra terminal):
   ```bash
   cd frontend
   cp .env.example .env      # en Windows: copy .env.example .env
   npm install
   npm run dev               # http://localhost:5173
   ```

## API y ORM
Los endpoints están visibles en `backend/src/apis/`: `productApi.js`,
`authApi.js` y `systemApi.js`. Ahí se declaran los métodos y rutas HTTP; la
lógica de cada operación está en `backend/src/controllers/`. Los modelos
Sequelize en `backend/src/models/`
describen las tablas `products` y `users`. Los controladores usan esos modelos
para consultar y modificar datos, en lugar de escribir consultas SQL.

## Variables de entorno
| Variable | Descripción |
|---|---|
| PORT | Puerto de la API (5000). Render y Railway lo asignan solos |
| DATABASE_URL | Cadena de conexión a PostgreSQL (local o Neon con `?sslmode=require`) |
| CLIENT_URL | URL exacta del frontend autorizada por CORS (local: `http://localhost:5173`) |
| SESSION_SECRET | Secreto aleatorio largo para firmar las sesiones |
| READ_ONLY | `true` = solo consulta; `false` = permite el CRUD a administradores |
| ADMIN_EMAIL / ADMIN_PASSWORD | Opcionales: crean la cuenta administradora inicial si no existe |

El frontend usa `VITE_API_URL` como dirección base del backend (local:
`http://localhost:5000`). En producción define esa variable al compilar el
frontend. El backend debe tener `CLIENT_URL` con la URL pública exacta del
frontend para aceptar solicitudes con sesión.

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

## Compilar localmente
```bash
npm run build --prefix frontend
npm install --prefix backend
```

## Despliegue (Neon + Render)
Se necesitan dos servicios Render y una base de datos PostgreSQL en Neon:

1. **API (Web Service):** Root Directory `backend`, Build Command `npm install`,
   Start Command `npm start`, Health Check Path `/api/health`. Define
   `DATABASE_URL`, `CLIENT_URL` (URL del frontend), `SESSION_SECRET`,
   `NODE_ENV=production` y, si necesitas altas/ediciones/bajas,
   `READ_ONLY=false`.
2. **Frontend (Static Site):** Root Directory `frontend`, Build Command
   `npm install && npm run build`, Publish Directory `dist`, y variable
   `VITE_API_URL` con la URL del Web Service. Configura la regla de rewrite
   `/*` → `/index.html` para que funcionen las rutas de React.

El API es parte del backend: no se despliega como un tercer servicio. Los pasos
completos y el checklist de evidencia están en [docs/entrega-5.md](docs/entrega-5.md).
