# Backend SIGEM PyME

API REST construida con Node.js, Express y MySQL. Requiere Node.js 20 o superior.

## SIGEM-Pyme v2.0: por dónde empezar

- Para integrar un cliente: [contrato de la API](docs/contrato-api-v2.md), con métodos, permisos, respuestas y cambios incompatibles.
- Para preparar una copia local: [arquitectura, modelo de datos y requisitos de esquema](docs/arquitectura-y-datos-v2.md).
- Para operar el minimarket: [manual de usuario](docs/manual-usuario-v2.md).

Alcance acreditado: instalación local, 126/126 pruebas backend y 41/41 frontend (167 en total), seis recorridos, comprobación de tipos y compilación según la [validación C2.1](docs/validacion-c2-1.md). Esta edición documental no volvió a ejecutar el producto ni comprobó infraestructura remota. El perfil RCV es provisional; no hay homologación ni conexión al SII.

## Instalación

1. Desde la raíz del repositorio, instala las dependencias:

   ```sh
   npm install
   ```

2. Copia `.env.example` a `.env` y configura MySQL. Genera dos claves **independientes** con `openssl rand -hex 32`: `JWT_SECRET` para las sesiones y `APPLICATION_JWT_SECRET` para las plataformas. No uses estas claves como secretos de cliente.
3. Prepara una base **local y desechable** con el DDL empresarial de solo estructura suministrado por separado, sus vistas y las migraciones 001–004 según sus [prerrequisitos](docs/arquitectura-y-datos-v2.md). La 001 solo crea dos tablas heredadas; no instala el dominio. La estructura no aprovisiona trabajadores, permisos ni datos comerciales.
4. Inicia en desarrollo con `npm run dev`, o con `npm start`.

El servidor escucha en `PORT` (3000 por defecto). Las rutas de negocio usan `/api`; el intercambio de credenciales usa `/oauth/token`.

## Administración de trabajadores

El maestro empresarial es `usuario`, no la tabla heredada `users`. El inicio de sesión utiliza correo y contraseña sin selector de empresa. Antes de habilitar las escrituras se requiere el [índice único global sobre el correo](database/migrations/003_usuario_email_global.md). La migración no selecciona ni elimina cuentas duplicadas. Su estado en Railway no se verificó.

| Ruta bajo `/api` | Permiso | Contrato |
|---|---|---|
| `GET /usuarios` | `usuarios:ver` | Lista de trabajadores de la empresa autenticada, sin hashes ni contraseñas. |
| `POST /usuarios` | `usuarios:crear` | `nombre`, `email`, `rol`, `password` inicial. Crea una cuenta activa; devuelve `201` con `{id}` en `data`. |
| `PATCH /usuarios/:id` | `usuarios:editar` | Edita `nombre`, `email` o `rol`; devuelve `{ok:true}` en `data`. No cambia contraseñas. |
| `PATCH /usuarios/:id` con `{"activo":false}` | `usuarios:eliminar` | Desactiva sin borrar. Combinar la desactivación con una edición exige ambos permisos. |

Un correo ocupado devuelve `409` sin identificar otra cuenta ni empresa. Un trabajador fuera de la empresa del actor no se distingue de uno inexistente (`404`). La escritura y los eventos administrativos se confirman en la misma transacción. `GET /bitacora` conserva la consulta por empresa.

**Prueba de integración local:** `tests/workers.test.js` requiere un MySQL desechable en loopback, el DDL de solo estructura en `../SIGEM-Pyme_schema.sql` y acceso para crear exclusivamente un esquema temporal nuevo. Con `T1_DB_USER`, `T1_DB_PASSWORD` y `T1_DB_PORT` inyectados en el proceso de prueba, ejecutar `T1_WORKERS_MYSQL=1 node --test tests/workers.test.js`. No usar credenciales de producción ni versionar el volcado.

## Autenticación de usuarios y plataformas

| Operación | Credencial | Resultado |
| --- | --- | --- |
| Login del navegador (`POST /api/auth/login`) | Correo y contraseña; no requiere token de plataforma | Solo un usuario habilitado, no bloqueado y con credenciales válidas recibe una sesión. |
| Registro (`POST /api/auth/register`) | `X-Application-Token` con `auth:access` | Sin autorización de plataforma: `401`. Con plataforma autorizada y cuerpo válido: `403`, porque el alta pública está deshabilitada. No crea cuentas, asigna roles ni emite sesiones. |
| Recursos de negocio protegidos | `Authorization: Bearer <token de usuario>` | Se aplican los controles de usuario y los permisos de cada ruta. Un token de plataforma no sustituye a una sesión. |

El alta de cuentas es administrativa. La autorización de plataforma no vincula las cuentas a una empresa ni determina su rol. El navegador no intercambia credenciales de plataforma: no coloques secretos en React, variables `VITE_*`, almacenamiento del navegador ni archivos estáticos.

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
| `grant-scope <client-id> auth:access` / `revoke-scope <client-id> auth:access` | Permite o impide superar el control de plataforma del registro. No habilita el alta pública ni concede permisos de usuario. |

Cada cambio y su evento en `platform_audit` se confirman en la misma transacción. Los fallos no dejan cambios parciales. `npm run client -- --help` muestra la sintaxis sin conectarse.

**Prueba de integración:** `SIGEM_TEST_MYSQL_PORT=<puerto> npm test` usa un servidor MySQL **desechable** en `127.0.0.1`, con usuario `root` sin contraseña. Crea y elimina únicamente un esquema temporal de prueba. Sin ese puerto, la prueba MySQL se omite.

### Configurar el registro manual e intercambiar tokens

1. Asigna un `client_id` a cada plataforma (p. ej., `portal`) y genera su `client_secret` con `openssl rand -hex 32`. Guarda el secreto únicamente en el backend de la plataforma. Calcula su SHA-256 sobre el texto exacto, sin salto de línea. Con `CLIENT_SECRET` cargado en tu shell: `printf %s "$CLIENT_SECRET" | openssl dgst -sha256`.
2. Configura en SIGEM el mapa de identificadores y hashes: `APPLICATION_CLIENTS='{"portal":"<hash de 64 caracteres hexadecimales>"}'`. Reinicia todas las instancias después de un cambio. Un mapa vacío no autoriza a ninguna plataforma. Para desactivar una, elimina su entrada y reinicia; sus tokens de aplicación dejan de aceptarse. Esto no cierra sesiones de usuario ya emitidas.
3. Desde el backend de la plataforma, envía `POST /oauth/token` con HTTP Basic (`client_id:client_secret`) y el formulario `grant_type=client_credentials`. Usa HTTPS fuera del entorno local. La respuesta contiene `access_token`, `token_type`, `expires_in` (900 segundos) y `scope` (`auth:access`). Para renovarlo, repite el intercambio.
4. Solo el backend de la plataforma envía el `access_token` **sin prefijo Bearer** en `X-Application-Token` al registro. En modo MySQL, el control consulta si el cliente continúa activo y conserva su permiso, incluso si su token todavía no ha vencido.
5. El navegador envía `{ "email": "...", "password": "..." }` al login. Para los recursos protegidos usa `data.token` en `Authorization: Bearer <token de usuario>`.

## Rutas iniciales

- `GET /api/health`: estado de la API.
- `POST /api/auth/register`: comprueba la plataforma; no permite el alta pública.
- `POST /api/auth/login`: inicia sesión y devuelve un token JWT.
- `GET /api/users/me`: perfil del usuario autenticado.
- `GET /api/users`: lista solo los usuarios de la empresa de la sesión. Exige `usuarios:ver`; el perfil propio no requiere ese permiso.
- `GET /api/dashboard`: devuelve solo los indicadores permitidos para el rol vigente. La serie semanal requiere `ventas:ver`; un grupo no autorizado se omite, no se devuelve con valores en cero.

**Compatibilidad con `/api/products`.** La tabla heredada `products` no distingue empresas. Las rutas de lectura, creación, actualización y eliminación siguen montadas, pero responden `403` a sesiones empresariales válidas sin leer ni modificar el catálogo. Un token de plataforma no es una sesión de usuario (`401`). El inventario de consumidores solo identificó documentación y pruebas heredadas, no llamadas desde el frontend de SIGEM. Los clientes externos que dependan del catálogo global ya no podrán usarlo.

**Autorización C2.1.** Las rutas con permisos, el perfil y el panel comprueban que el trabajador siga activo en la empresa del token. `/api/alertas`, incluido el marcado histórico, exige `inventario:ver` vigente. Las concesiones no se almacenan en caché en la API. El cierre de sesión sigue siendo local al cliente; no revoca copias del JWT. Véase el [perfil opcional de permisos](docs/permisos-vigentes.md).

## Estructura

```text
src/
  config/       configuración de entorno y pool MySQL
  middlewares/  autenticación, validación y manejo de errores
  modules/      identidad, administración, inventario, compras, ventas, documentos y gestión
  routes/       composición de rutas de la API
  utils/        logger y respuestas HTTP
  app.js        configuración de Express
  server.js     conexión a MySQL e inicio del servidor
database/
  migrations/   scripts SQL versionados
  seeds/        datos iniciales
tests/          pruebas automatizadas
```
