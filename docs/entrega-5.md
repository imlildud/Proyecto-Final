# Entrega 5 — HU05 Usar el catálogo publicado (Jornada 5)

## Cómo quedó armado el despliegue
Se publica **un solo servicio** en Render. Al construirlo se compila React (`frontend/dist`) y Express sirve esa carpeta además de la API, así que catálogo y API comparten URL:

- `https://<nombre>.onrender.com/` → catálogo de React
- `https://<nombre>.onrender.com/api/products` → API
- `https://<nombre>.onrender.com/api/health` → comprobación de que la API llega a PostgreSQL

Como todo sale del mismo origen, React llama a `/api/...` con rutas relativas y no hace falta `VITE_API_URL` ni configurar CORS para producción. La base de datos es PostgreSQL en Neon.

La URL pública no tiene login (eso es la INV01), así que se publica con `READ_ONLY=true`: cualquiera puede consultar, pero la API rechaza con 403 las altas, ediciones y bajas, y React no muestra esos botones. El CRUD completo se demuestra en local desde `main` con datos ficticios (`READ_ONLY=false`).

## Paso 1. Base de datos en Neon
1. Entra a https://neon.tech, crea un proyecto y una base (la que viene por defecto sirve).
2. En el panel, botón **Connect**, copia la cadena de conexión. Debe terminar en `?sslmode=require`. Si trae `&channel_binding=require` y la conexión da error, quítalo.
3. Abre el **SQL Editor** de Neon, pega todo el contenido de `backend/sql/schema.sql` y ejecútalo. Crea la tabla `products` y los 2 productos de ejemplo.

Cargar el esquema desde el SQL Editor evita tener que cambiar tu `.env` local a Neon y olvidarte de regresarlo.

## Paso 2. Servicio web en Render
1. En https://render.com: **New → Web Service** y conecta el repositorio de GitHub. Elige la rama que integra el trabajo (`main`).
2. Configura:
   - **Root Directory:** vacío (la raíz del repo)
   - **Runtime:** Node
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path** (en Advanced): `/api/health`
3. En **Environment** agrega:

| Variable | Valor |
|---|---|
| DATABASE_URL | la cadena de Neon del paso 1 |
| READ_ONLY | `true` |

   `PORT` no se define, Render lo asigna solo.
4. **Create Web Service** y espera a que el despliegue termine en "Live".

Cada `git push` a la rama conectada vuelve a desplegar.

### Si el curso pide Railway
Es lo mismo: Build `npm run build`, Start `npm start`, variables `DATABASE_URL` y `READ_ONLY=true`. Railway también asigna `PORT` por su cuenta.

## Aviso para la demostración
En el plan gratuito Render apaga el servicio tras unos minutos sin visitas y Neon suspende la base. La primera carga después de eso puede tardar entre 30 y 60 segundos. Abran la URL un par de minutos antes de demostrar.

## Comprobaciones
1. `https://<url>/api/health` → `{"success":true,"status":"ok","database":"connected"}`
2. `https://<url>/` desde **otro equipo o desde el celular con datos móviles** → carga el catálogo con los datos de Neon.
3. Recargar en `https://<url>/product/1` no debe dar "Cannot GET" (se ve el mensaje de solo consulta).
4. Postman: `POST https://<url>/api/products` con un producto válido → `403`. `GET /api/products` → `200`.
5. En local, `READ_ONLY=false`, desde `main`: alta, edición y baja completas.

## Evidencia a capturar
- [ ] Captura de Render con el servicio en "Live", sus comandos de build/arranque y las variables (sin mostrar el valor de DATABASE_URL).
- [ ] `/api/health` en el navegador con la URL pública visible.
- [ ] El catálogo abierto desde otro equipo (o celular) con la URL visible.
- [ ] Postman: `GET` público → 200 y `POST` → 403 en la URL publicada.
- [ ] CRUD completo en local con datos ficticios (alta, edición, baja con cancelar y confirmar).
- [ ] `npm test` en verde en `backend`.
- [ ] Captura del tablero con HU05 en Liberada y enlace al pull request y al commit integrado.
- [ ] Etiqueta del incremento: `git tag u4-j5` y `git push origin u4-j5`.

## Texto sugerido para la tarjeta HU05 (GitHub Projects)
- Responsable: ___  | Jornada: 5
- Criterios: la URL abre en otro equipo y el catálogo carga datos de PostgreSQL; la URL abierta solo permite consulta pública y el CRUD completo se demuestra en el entorno de práctica con datos ficticios.
- Subtareas: compilación de React · Express sirve `frontend/dist` · variables de entorno · base en Neon · servicio en Render · modo solo consulta (`READ_ONLY`) · probar URL desde otro equipo · pruebas · README.
- Rama/PR: ___  | Etiqueta: u4-j5
