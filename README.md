# Backend SIGEM PyME

API REST construida con Node.js, Express y MySQL. Requiere Node.js 20 o superior.

## Instalación

1. Desde la raíz del repositorio, instala las dependencias:

   ```sh
   npm install
   ```

2. Copia `.env.example` a `.env` y configura MySQL. Genera dos claves **independientes** con `openssl rand -hex 32`: `JWT_SECRET` para las sesiones y `APPLICATION_JWT_SECRET` para las plataformas. No uses estas claves como secretos de cliente.
3. Crea la base de datos indicada en `DB_NAME` y ejecuta `database/migrations/001_create_users_and_products.sql`.
4. Inicia en desarrollo con `npm run dev`, o con `npm start`.

El servidor escucha en `PORT` (3000 por defecto). Las rutas de negocio usan `/api`; el intercambio de credenciales usa `/oauth/token`.

## Autorizar una plataforma para iniciar sesiones

1. Asigna un `client_id` a cada plataforma (p. ej., `portal`) y genera su `client_secret` con `openssl rand -hex 32`. Guarda el secreto únicamente en el backend de la plataforma. Calcula su SHA-256 sobre el texto exacto, sin salto de línea. Con `CLIENT_SECRET` cargado en tu shell: `printf %s "$CLIENT_SECRET" | openssl dgst -sha256`.
2. Configura en SIGEM el mapa de identificadores y hashes: `APPLICATION_CLIENTS='{"portal":"<hash de 64 caracteres hexadecimales>"}'`. Reinicia todas las instancias después de un cambio. Un mapa vacío no autoriza a ninguna plataforma. Para desactivar una, elimina su entrada y reinicia; sus tokens de aplicación dejan de aceptarse. Esto no cierra sesiones de usuario ya emitidas.
3. Desde el backend de la plataforma, envía `POST /oauth/token` con HTTP Basic (`client_id:client_secret`) y el formulario `grant_type=client_credentials`. Usa HTTPS fuera del entorno local. La respuesta contiene `access_token`, `token_type`, `expires_in` (900 segundos) y `scope` (`auth:access`). Para renovarlo, repite el intercambio.
4. Envía el `access_token` **sin el prefijo Bearer** en `X-Application-Token` al llamar a `/api/auth/login` o `/api/auth/register`. El cuerpo JSON del login sigue siendo `{ "email": "...", "password": "..." }`. Sin token de plataforma válido, ambas rutas devuelven 401 antes de verificar los datos de usuario.
5. Usa el **token de usuario** de `data.token`, no el de plataforma, en `Authorization: Bearer <token>` para usuarios y productos. El token de plataforma autoriza el intento de acceso; no concede permisos sobre esos recursos ni vincula las cuentas a un tenant.

## Rutas iniciales

- `GET /api/health`: estado de la API.
- `POST /api/auth/register`: crea una cuenta y devuelve un token JWT.
- `POST /api/auth/login`: inicia sesión y devuelve un token JWT.
- `GET /api/users/me`: perfil del usuario autenticado.
- `GET /api/users`: lista de usuarios autenticado.
- `GET /api/products`: lista productos autenticado.
- `GET /api/products/:id`: consulta un producto autenticado.
- `POST /api/products`: crea un producto autenticado.
- `PUT /api/products/:id`: actualiza un producto autenticado.
- `DELETE /api/products/:id`: elimina un producto autenticado.

En esta base inicial, cualquier usuario autenticado puede administrar productos y consultar la lista de usuarios; agrega roles y permisos antes de exponer esas operaciones en producción.

## Estructura

```text
src/
  config/       configuración de entorno y pool MySQL
  middlewares/  autenticación, validación y manejo de errores
  modules/      módulos de autenticación, usuarios y productos
  routes/       composición de rutas de la API
  utils/        logger y respuestas HTTP
  app.js        configuración de Express
  server.js     conexión a MySQL e inicio del servidor
database/
  migrations/   scripts SQL versionados
  seeds/        datos iniciales
tests/          pruebas automatizadas
```
