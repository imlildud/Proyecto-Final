# Login con roles y permisos

Este documento explica lo que se agregó al catálogo para que haya **inicio de sesión** y **dos roles**.
Parte de la propuesta de la investigación INV01 (flujo de login y matriz de permisos).

## Qué cambió, en pocas palabras

- Ahora existen cuentas de usuario. Cada cuenta tiene un correo, una contraseña (guardada como hash, nunca en texto plano) y un **rol**.
- Hay dos roles:
  - **admin**: puede crear, editar y eliminar productos.
  - **visitante**: puede consultar el catálogo, igual que alguien sin cuenta.
- Quien no ha iniciado sesión solo puede consultar el catálogo.
- La API es la que decide los permisos. React solo muestra u oculta botones para comodidad.

## Matriz de permisos

| Operación | Sin sesión | Usuario con rol visitante | Administrador |
|---|---|---|---|
| Consultar (`GET /api/products`, `GET /api/products/:id`) | 200 | 200 | 200 |
| Registrar (`POST /api/products`) | 401 | 403 | 201 |
| Editar (`PUT /api/products/:id`) | 401 | 403 | 200 (404 si no existe) |
| Eliminar (`DELETE /api/products/:id`) | 401 | 403 | 200 (404 si no existe) |
| Iniciar sesión (`POST /api/auth/login`) | 200 o 401 | n/a | n/a |

## Cómo funciona

1. React manda correo y contraseña a `POST /api/auth/login`.
2. Express busca al usuario con el modelo Sequelize `User` y compara la contraseña con el hash.
3. Si coincide, regenera la sesión y responde 200 con una cookie `HttpOnly`; en producción usa `SameSite=None; Secure` para permitir solicitudes desde el frontend desplegado aparte.
   Si falla, responde 401 con **el mismo mensaje** tanto si el correo no existe como si la contraseña está mal.
4. En cada petición que modifica el catálogo, `apis/productApi.js` ejecuta primero `requireAuth` (401 si no hay sesión)
   y luego `requireRole("admin")` (403 si el rol no alcanza), y después el controlador de siempre.
5. `POST /api/auth/logout` destruye la sesión en el servidor. `GET /api/auth/me` dice quién tiene la sesión abierta.

## Archivos nuevos y modificados

Backend
- `src/utils/password.js`: hash y verificación de contraseñas con scrypt (viene incluido en Node).
- `src/utils/loginLimiter.js`: bloqueo temporal tras 5 intentos fallidos.
- `src/middleware/session.js`: configuración de la sesión (cookie, caducidad, almacén en PostgreSQL).
- `src/middleware/auth.js`: `requireAuth` y `requireRole`.
- `src/controllers/authController.js`, `src/apis/authApi.js`, `src/schemas/authSchema.js`: login, logout y me.
- `src/models/Product.js` y `src/models/User.js`: definen las tablas mediante Sequelize.
- `src/config/initAuth.js`: crea las tablas desde los modelos y las cuentas iniciales.
- `scripts/createUser.js`: crea un usuario desde la terminal (`npm run user:create`).
- Modificados: `src/app.js`, `src/server.js`, `src/apis/productApi.js`, `src/middleware/readOnly.js`, `.env.example`, `package.json`.

Frontend
- `src/components/LoginPage.jsx` (nuevo): pantalla de inicio de sesión.
- Modificados: `src/store/useProductStore.js`, `src/App.jsx`, `src/components/ProductCard.jsx`, `src/components/ProductPage.jsx`.

Pruebas
- `tests/auth.test.js` (nuevo) y `tests/helpers/authHelper.js` (nuevo).
- `tests/products.test.js` (modificado): ahora inicia sesión como admin antes de crear, editar y eliminar.

## Base de datos

No hay que correr SQL a mano. Al arrancar, Sequelize crea las tablas declaradas
en `src/models/` si aún no existen:
- `users` (`id`, `email`, `password_hash`, `role`, `created_at`); el modelo valida el correo y el rol;
- `products` (`id`, `name`, `price`, `image`, `created_at`);
- la tabla `session` (la crea la librería `connect-pg-simple`).
Para cargar productos de ejemplo en una base vacía, ejecuta `npm run db:init`
desde `backend`.

## Variables de entorno

| Variable | Para qué sirve |
|---|---|
| `SESSION_SECRET` | Clave para firmar la cookie de sesión. Larga y aleatoria (mínimo 16 caracteres). |
| `ADMIN_EMAIL` y `ADMIN_PASSWORD` | Cuenta de administrador que se crea al arrancar **si ese correo no existe**. La contraseña debe tener 12 caracteres o más. |
| `VISITOR_EMAIL` y `VISITOR_PASSWORD` | Igual, para una cuenta con rol visitante (sirve para probar el 403). Opcional. |
| `READ_ONLY` | Interruptor general de solo consulta. Con `true` **nadie** puede escribir, ni el admin. Para usar el CRUD debe estar en `false`. |
| `CLIENT_URL` | Origen exacto del frontend permitido por CORS y por la verificación de origen de las escrituras. |

Para generar un `SESSION_SECRET`:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Cómo probarlo

1. Con el backend corriendo, abre el catálogo y pulsa **Iniciar sesión**.
2. Entra con el visitante: no aparecen botones de escritura, y si abres `/product/1` a mano dice que no tienes permiso.
3. Cierra sesión y entra como admin: aparecen **+ Nuevo producto**, **Editar** y **Eliminar**.
4. Pruebas automáticas: `cd backend && npm test`.

Con Postman o `curl` se puede ver cada código: un `POST /api/products` sin cookie da 401, con la cookie de un visitante da 403 y con la de un admin da 201.

## Decisiones de seguridad (y sus límites)

- **Hash con scrypt (N=2^15, r=8, p=3).** La guía de OWASP recomienda Argon2id y acepta scrypt cuando Argon2id no está disponible, con esos parámetros entre sus configuraciones válidas. Elegimos scrypt porque ya viene en Node y no hay que instalar nada. El hash se guarda con sus parámetros, así se puede subir el costo después.
- **Contraseñas nuevas de 12 a 128 caracteres**, sin reglas de composición.
- **Mensaje de error genérico** en el login y el mismo trabajo de cálculo aunque el correo no exista.
- **Sesión en el servidor**: la cookie solo lleva un identificador. Caduca a los **30 minutos sin actividad** y, de todas formas, a las **8 horas** de haber iniciado sesión. Al iniciar sesión se regenera el identificador y al cerrar sesión se destruye en el servidor.
- **El rol se lee de la base en cada petición protegida.** Si a alguien le quitan el rol de admin o borran su cuenta, pierde el permiso de inmediato, sin esperar a que caduque la sesión.
- **Intentos fallidos**: 5 fallos con el mismo correo desde la misma IP bloquean ese intento durante un rato (429). El contador vive en memoria, así que se reinicia cuando el servidor se reinicia.
- **CSRF**: como el frontend y el backend se despliegan en orígenes distintos, las cookies de producción usan `SameSite=None; Secure`. CORS y una verificación del encabezado `Origin` limitan las escrituras al frontend configurado en `CLIENT_URL`.
- **No hay registro público.** Las cuentas se crean con las variables `ADMIN_*` / `VISITOR_*` o con `npm run user:create`.
- Fuera de alcance: autenticación de varios factores y recuperación de contraseña.

## Diferencias con la propuesta INV01

- La propuesta decía que la sesión guardaría `id` y `role`. Aquí la sesión guarda solo el `id` y el rol se consulta en la base en cada petición (más seguro, porque un cambio de rol se aplica al instante).
- La propuesta dejaba pendiente qué librería usar para el hash: se usó scrypt de Node.
- El tiempo absoluto de 8 horas, que en la propuesta quedaba como algo que había que escribir a mano, ya está implementado en `middleware/auth.js`.
