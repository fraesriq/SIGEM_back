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

SIGEM admite dos registros **excluyentes**: `env` (por defecto, compatible con las instalaciones existentes) y `mysql` (administración por CLI). El registro MySQL nunca consulta `APPLICATION_CLIENTS`, tampoco ante un error de conexión.

### Administrar clientes con MySQL

1. En una base de desarrollo, aplica **una sola vez** `database/migrations/002_platform_clients.sql`. No modifica usuarios ni productos. La API necesita lectura de las tablas de plataformas; reserva los permisos de escritura para la cuenta que use la CLI. Para una base no local se exige TLS con certificado e identidad válidos.
2. Configura `APPLICATION_CLIENT_STORE=mysql` para la CLI junto con `DB_*` y las dos claves JWT independientes. Desde una terminal privada, sin grabación de salida, ejecuta:

   ```sh
   npm run client -- create "Portal de ventas" auth:access
   ```

   Entrega `client_id` y `client_secret` al backend de la plataforma mediante un canal seguro. El secreto se muestra solo al generarlo; MySQL conserva su hash. `secret_id` identifica el secreto para su posterior revocación.
3. Antes de cambiar una instalación existente, crea y distribuye las credenciales nuevas para cada plataforma. Coordina el cambio de todas las instancias a `APPLICATION_CLIENT_STORE=mysql` y reinícialas. Los clientes del mapa y los tokens de plataforma anteriores no se importan; los clientes deben pedir un token nuevo. Las sesiones de usuario no cambian. **No vuelvas a `env` con el mapa antiguo**: podrías volver a admitir clientes desactivados en MySQL.

Ejecuta `npm run client -- <comando>`:

| Comando | Efecto |
| --- | --- |
| `list` | Muestra clientes, estado, permisos e identificadores de secretos activos; no muestra hashes ni secretos. |
| `rotate <client-id>` | Genera un segundo secreto sin invalidar el anterior. Después del cambio en la plataforma, revoca el anterior. Máximo dos secretos activos. |
| `revoke-secret <client-id> <secret-id>` | Impide nuevos intercambios con ese secreto. Los tokens ya emitidos siguen válidos hasta su vencimiento salvo que se suspenda o revoque el cliente o se le quite el permiso. |
| `suspend <client-id>` / `activate <client-id>` | Suspende o restablece el acceso, incluso para tokens aún vigentes. |
| `revoke <client-id>` | Revoca definitivamente el cliente y sus secretos. |
| `grant-scope <client-id> auth:access` / `revoke-scope <client-id> auth:access` | Asigna o retira el permiso de acceso a login/registro; no concede permisos de usuario. |

Cada cambio y su evento en `platform_audit` se confirman en la misma transacción. Los fallos no dejan cambios parciales. `npm run client -- --help` muestra la sintaxis sin conectarse.

**Prueba de integración:** `SIGEM_TEST_MYSQL_PORT=<puerto> npm test` usa un servidor MySQL **desechable** en `127.0.0.1`, con usuario `root` sin contraseña. Crea y elimina únicamente un esquema temporal de prueba. Sin ese puerto, la prueba MySQL se omite.

### Configurar el registro manual e intercambiar tokens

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
