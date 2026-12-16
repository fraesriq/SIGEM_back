# Contrato HTTP de SIGEM-Pyme v2.0

Este catálogo distingue lo que puede invocar un cliente de lo que muestra la interfaz. **Las rutas de las tablas llevan el prefijo `/api`, salvo `/oauth/token`.** Los ejemplos completos de cada operación comercial están enlazados en su sección. Para la instalación y las relaciones entre datos, consulte la [arquitectura](arquitectura-y-datos-v2.md); para los recorridos por pantalla, el [manual de usuario](manual-usuario-v2.md).

## Convenciones de integración

- En JSON, el éxito tiene forma `{"success":true,"data":…}`. El estado es **200 salvo indicación expresa**. El error habitual es `{"success":false,"error":{"message":"…"}}`. OAuth, el rechazo del token de aplicación y los archivos adjuntos tienen sus propios formatos. En las tablas, «sin entrada» significa que no se necesitan cuerpo ni filtros de negocio.
- Los permisos son acumulativos cuando se indica «+». Use `Authorization: Bearer <JWT de usuario>`; la API obtiene empresa y actor de la sesión, no de la pantalla o del cuerpo. `401`: falta sesión válida; `403`: no se concede la operación. Un objeto ajeno no debe resolverse como propio. No se presupone que las relaciones de una base histórica estén saneadas.
- `400` indica, entre otros casos, una regla de negocio o un filtro inválido; el [validador de rutas](../src/middlewares/validate.middleware.js) responde `422` cuando el cuerpo, identificador o consulta no satisface su esquema. `404` indica recurso/ruta no disponible; `409`, conflicto de identidad, stock, versión o estado según operación. No interpretar un `200` de importación como aceptación de todos los registros.

## Identidad y administración (T1, C2.1)

| Método y ruta | Acceso | Entrada → respuesta y excepciones |
|---|---|---|
| `GET /health` | Público | Sin entrada → `{"status":"ok"}` en `data`; no prueba la conexión a MySQL. |
| `POST /oauth/token` | Plataforma: HTTP Basic | Formulario `grant_type=client_credentials`, `scope` opcional `auth:access` → JSON sin envoltorio: `access_token`, `token_type`, `expires_in:900`, `scope`. `400` grant/scope no admitido; `401` cliente inválido. `no-store`. |
| `POST /auth/register` | `X-Application-Token` sin prefijo, `auth:access` | `name`, `email`, `password`. Plataforma no válida: `401` con `message` de primer nivel; autorizada y cuerpo inválido: `422`; cuerpo válido: **403**, alta pública deshabilitada. No crea cuenta. |
| `POST /auth/login` | Público, sin token de plataforma | `email`, `password` → `data.token` y `data.user` con identidad, empresa, rol y permisos iniciales. `422` formato; `401` credenciales inválidas/correo ambiguo; `403` cuenta inactiva; `423` bloqueo temporal. |
| `POST /auth/logout` | JWT de usuario | Sin cuerpo → `{ok:true}`. No consulta permisos ni revoca el JWT: el cliente retira su copia. |
| `GET /users/me` | Cuenta vigente, sin permiso adicional | Sin filtro → perfil propio sin lista de permisos. Con `?permisos=1` añade `data.permisos` y `Cache-Control: no-store`. |
| `GET /users` | `usuarios:ver` | Sin entrada → perfiles de la empresa, con identificadores de empresa y rol, estado y datos de acceso, sin hashes. No es el catálogo global heredado. |
| `GET /usuarios` | `usuarios:ver` | Sin entrada → lista administrativa: `id,nombre,email,rol,activo,bloqueado` y último login cuando existe. |
| `POST /usuarios` | `usuarios:crear` | `nombre,email,rol,password` → `201 {id}`. Rol predefinido, correo global único (`409`), contraseña inicial de al menos 8 caracteres y máximo 72 bytes. |
| `PATCH /usuarios/:id` | `usuarios:editar` para datos; `usuarios:eliminar` para baja; ambos si se combinan | Uno o más de `nombre,email,rol`, o `{"activo":false}` → `{ok:true}`. No reactiva ni cambia contraseña. `400` campos/ID inválidos; `404` ajeno/inexistente; `409` correo ocupado. |
| `GET /roles-permisos` | `usuarios:ver` | Sin entrada → catálogo **global** `{rol,nombre,permisos}` por rol. No hay escritura de concesiones. |
| `GET /bitacora` | `usuarios:ver` | Sin entrada → últimos 500 eventos como máximo de la empresa (fecha, usuario, acción, entidad, IP y detalle). |
| `GET /parametros` | `parametros:ver` | Sin entrada → lista empresarial `{clave,valor,descripcion}`. Lectura histórica, sin escritura genérica. |
| `GET /configuracion-negocio` | `ADMIN` + `parametros:ver` | Sin entrada → ficha empresarial y plazo de avisos. |
| `PUT /configuracion-negocio` | `ADMIN` + `parametros:editar` | Reemplaza ficha: `razonSocial`, `diasAlertaVencimiento` (0–365), `nombreFantasia` y `direccion` opcionales → valores guardados; omitir los opcionales los borra. |

Los roles de trabajador son `ADMIN`, `ADMINISTRATIVO`, `BODEGA`, `VENTAS` y `CONTADOR`. No derive las concesiones del nombre del rol. La [sincronización C2.1](validacion-c2-1.md) distingue dos tiempos: cada solicitud con permiso iniciada **después** de confirmar un cambio consulta el rol y las concesiones actuales en MySQL, sin la antigua caché por proceso. Una pestaña inactiva no recibe avisos en tiempo real. La SPA comprueba el [perfil efectivo](permisos-vigentes.md) al iniciar/restaurar sesión, navegar o volver a la pestaña. Ante `401` de la sesión actual, la descarta. Un 403 de una operación autenticada de la sesión vigente invalida los datos protegidos y pide comprobar el perfil, sin reintentar la operación. Se excluyen login, logout y la propia consulta `/users/me`; repetir el mismo GET denegado no dispara otra comprobación mientras no se reinicie el seguimiento o tenga éxito esa lectura. Un permiso secundario perdido no debe ocultar una consulta que sigue autorizada.

Fuentes: [autenticación](../src/modules/auth/auth.routes.js), [plataforma](../src/modules/auth/application.js), [perfil](../src/modules/users/users.controller.js), [administración](../src/modules/admin/admin.routes.js) y [ficha del negocio](configuracion-negocio.md).

## Compra directa, proveedores y obligaciones (T2, T3, T6)

| Método y ruta | Permiso | Entrada → resultado |
|---|---|---|
| `GET /proveedores` | `compras:ver` | Sin entrada → fichas con ID, RUT, razón social y contacto. |
| `POST /proveedores` | `compras:crear` | RUT con dígito verificador, `razonSocial` y contacto opcional → `201 {id}`; RUT duplicado en empresa: `409`. |
| `PATCH /proveedores/:id` | `compras:editar` | Campos parciales de ficha → `{ok:true}`; proveedor ajeno/inexistente: `404`. |
| `GET /compras` | `compras:ver` | Sin entrada → compras directas de la empresa, con líneas, condición original e importes. |
| `POST /compras` | `compras:crear` | `confirmacionId` (UUID), `proveedorId`, `condicionPago`, `lineas` de producto, cantidad, costo neto y lote si corresponde → `201 {id,numero,totalNeto,totalIva,total}`. Mismo UUID y contenido: mismo resumen; contenido distinto: `409`. |
| `GET /cuentas-por-pagar` | `compras:ver` | `?proveedorId=12` opcional → obligaciones con documento, saldo, estado y evidencia de pago/cierre cuando existe. |
| `POST /cuentas-por-pagar/:id/pago` | `compras:editar` | `{"medioPago":"TRANSFERENCIA"}` para saldo íntegro; `{}` para cierre sin importe → `{estado:"PAGADA",saldo:0}`. Repetir no duplica pago. Saldo parcial, estado incompatible o medio explícito para total cero: `409`. |

[Ficha y validación de proveedor](proveedores.md) · [Ejemplo de compra, cálculo de IVA e idempotencia](compra-directa.md) · [Pago completo y cierre sin importe](pagos-proveedores.md) · [Rutas de compras](../src/modules/compras/compras.routes.js).

## Inventario, alertas y caja (T2–T4, T6)

| Método y ruta | Permiso | Entrada → resultado |
|---|---|---|
| `GET /categorias` | `inventario:ver` | Sin entrada → categorías `{id,nombre}` del negocio. |
| `GET /productos` | `inventario:ver` | Sin entrada → catálogo empresarial, categoría, unidad, costo, precio, stock agregado, mínimo, vencimiento y estado. |
| `POST /productos` | `inventario:crear` | Código, nombre, categoría (admite `null`), unidad, costo, precio, mínimo y control de vencimiento → `201 {id}`. Código repetido por empresa: `409`. |
| `PATCH /productos/:id` | `inventario:editar` | Campos parciales del maestro → `{ok:true}`. No es un ajuste de existencias. |
| `GET /inventario/kardex` | `inventario:ver` | Sin entrada → hasta 500 movimientos con producto, fecha, tipo, cantidad, saldo posterior, origen y usuario. |
| `GET /conteos/disponibles` | `inventario:ver` | Sin entrada → productos activos con saldo y versión; identifica los no ajustables. |
| `POST /conteos/ajustar` | `inventario:editar` | `productoId,cantidadSistema,cantidadContada,version,motivo` y lote cuando aplica → `201 {id,diferencia,saldo}`. Sin diferencia: `400`; versión obsoleta: `409`, volver a contar. |
| `GET /alertas` | `inventario:ver` | Sin entrada → mínimos y vencimientos calculados de la empresa; IDs `stock:…`/`lote:…`, `leida:false`. No devuelve los registros históricos. |
| `PATCH /alertas/:id/leida` | `inventario:ver` | ID entero positivo histórico, sin cuerpo → `{ok:true}`; ID inválido: `422`; sin registro de inventario aplicable: `404`. No silencia un aviso vigente. |
| `POST /ventas/calculo` | `ventas:crear` | `medioPago`, `lineas:[{productoId,cantidad}]` → `totalComercial,ajusteRedondeo,montoCobrado`. No reserva stock. |
| `POST /ventas` | `ventas:crear` | Mismas líneas y medio; `recibido` solo y obligatoriamente en efectivo; importes esperados, `formaPago:"CONTADO"` y `folioExterno` opcionales → `201` con `id,numero,total`, desglose, recibido y vuelto. Stock insuficiente o importe esperado distinto: `409`. |

El POS admite 1–200 líneas, pago en efectivo, tarjeta o transferencia y cantidades positivas de hasta tres decimales. No acepta cliente ni crédito; la referencia externa no emite factura. **No hay clave de idempotencia de venta:** si se pierde la respuesta, compruebe la venta antes de confirmar de nuevo. El ajuste por versión tampoco equivale a una compra repetible por UUID.

[Ejemplo de producto](productos.md) · [Conteo y tratamiento de lotes](ajuste-inventario.md) · [Umbrales de alertas](alertas-inventario.md) · [Ejemplo de redondeo y vuelto](ventas-pos.md). Fuentes: [inventario](../src/modules/inventario/inventario.routes.js), [alertas](../src/modules/alertas/alertas.routes.js), [ventas](../src/modules/ventas/ventas.routes.js).

## Documentos y RCV (T5, T7)

| Método y ruta | Permiso | Entrada → resultado |
|---|---|---|
| `POST /importaciones` | `documentos:crear` | Multipart `file`, `tipo=XML_DTE`, **sin** `periodo`; factura individual 33 → resumen del intento, errores e IDs. `201` importada; `200` duplicada o rechazada. |
| `POST /importaciones/rcv` | `documentos:crear` | Multipart `file`, `tipo=RCV_COMPRAS` o `RCV_VENTAS`, `periodo=AAAA-MM` válido → resumen con recuentos y errores. `201` si incorpora filas (incluso parcial); `200` duplicado/rechazado. |
| `GET /rcv/plantillas/:libro` | `documentos:crear` | `COMPRA` o `VENTA` → adjunto CSV de ejemplo; libro inválido: `400`. |
| `GET /documentos` | `documentos:ver` | Sin filtros requeridos → listado con `id,tipo,folio,contraparte,fecha,total,estado`; el cliente localiza el documento en la lista. |
| `GET /documentos/:id` | `documentos:ver` | ID interno positivo, no folio → cabecera y detalles ordenados, folio e importes como texto. Ajeno/inexistente: `404`. |
| `GET /documentos/:id/xml` | `documentos:ver` | ID interno → adjunto XML original. Sin XML o documento accesible: `404`. |
| `GET /rcv/comparacion` | `documentos:ver` | Mes opcional, p. ej. `?periodo=2024-02`; por defecto mes chileno actual → `{periodo,resumen,registros}` por identidad y total; mes inválido: `400`. No modifica las fuentes. |
| `GET /exportacion-contable` | `documentos:ver` + `reportes:crear` | `periodo=AAAA-MM` obligatorio y `formato=csv` opcional → columnas y filas o adjunto. Compara los cuatro importes, no solo el total; conserva diferencias entre fuentes. |

Las cargas admiten un archivo de hasta 1 MiB; errores de formulario, tamaño o tipo: `400/413/415` antes del procesamiento. Un rechazo de contenido puede dejar constancia del intento, sin crear una factura. El XML repetido se reconoce por empresa y contenido; una identidad fiscal con otros bytes no reemplaza el original. Para el RCV cuenta también el libro y el período. Ninguna carga emite DTE, crea mercadería ni acredita compatibilidad con exportaciones oficiales.

[Perfil factura 33](formato-factura33.md) · [Resultados y duplicados XML](importacion-xml.md) · [Plantilla CSV y ejemplo de fila](perfil-rcv-provisional.md) · [Consulta y tipos de datos](repositorio-tributario.md) · [Estados de comparación](conciliacion-provisional.md) · [Columnas y conflictos de exportación](exportacion-contable.md). Fuentes: [importaciones](../src/modules/documentos/importacion.routes.js), [documentos](../src/modules/documentos/documentos.routes.js) y [comparación/exportación](../src/modules/documentos/comparacion-rcv.routes.js).

## Panel y reportes (T4, T7)

| Método y ruta | Permiso | Entrada → resultado |
|---|---|---|
| `GET /dashboard` | Cuenta vigente; `ventas:ver`, `compras:ver`, `inventario:ver`, `documentos:ver` por grupo | Mes válido opcional `periodo` → indicadores autorizados; sin grupos, `{}`. No sustituye los grupos omitidos por cero. |
| `GET /reportes/resumen-cobros` | `reportes:ver` + `ventas:ver` | `desde,hasta` opcionales → filas por fecha, medio y evidencia. Histórico sin evidencia: ajuste y cobro `null`. |
| `GET /reportes/ventas` | `reportes:ver` + `ventas:ver` | `desde,hasta` opcionales → ventas al contado con total comercial y evidencia de cobro. |
| `GET /reportes/compras` | `reportes:ver` + `compras:ver` | `desde,hasta` opcionales → compras directas con importes y saldo actual. |
| `GET /reportes/inventario` | `reportes:ver` + `inventario:ver` | Sin fechas → stock vigente por producto activo; enviar rango da `400`. |

Fechas inclusivas `AAAA-MM-DD`; cada extremo omitido toma el día actual de Chile. Fechas inexistentes o rango invertido: `400`. En los tres reportes básicos y la exportación contable, omitir `formato` entrega `{columnas,filas}`; `formato=csv` entrega la misma selección en UTF-8 con BOM y `;`. Otro formato: `400`. Vista previa y descarga llevan `private, no-store`; solo la descarga registra la auditoría antes de entregar el archivo.

[Indicadores por permiso](panel-gestion.md) · [Ejemplo de resumen](resumen-cobros.md) · [Ejemplo y reglas del CSV](reportes-basicos.md). Fuentes: [panel](../src/modules/dashboard/dashboard.routes.js), [resumen](../src/modules/ventas/resumen-cobros.routes.js) y [reportes básicos](../src/modules/reportes/reportes-basicos.routes.js).

## Compatibilidad: lo que sigue montado no es un circuito de escritura

| Método y ruta | Acceso | Entrada → resultado |
|---|---|---|
| `GET /ordenes-compra` | `compras:ver` | Sin entrada → órdenes de la empresa con número, proveedor, estado, total y líneas. Incluye órdenes anteriores sin UUID; no equivale al historial de compras directas. |
| `GET /ordenes-compra/pendiente-recepcion` | `compras:ver` | Sin entrada → orden emitida o parcialmente recibida más antigua con cantidades pedidas/recibidas, o `null`. No confirma una recepción. |
| `GET /conteos/actual` | `inventario:ver` | Sin entrada → líneas del último conteo abierto/cerrado o, si no hay, saldos agregados. No suministra la versión para ajustar. |
| `GET /clientes` | `ventas:ver` | Sin entrada → clientes activos de la empresa con `id,razonSocial,rut`; el POS no usa esta lista. |
| `GET /cotizaciones` | `ventas:ver` | Sin entrada → cabeceras con cliente, vigencia, estado, total y líneas. No hay conversión a venta. |
| `GET /cuentas-por-cobrar` | `ventas:ver` | Sin entrada → obligaciones con venta, vencimiento, saldo, estado y líneas. No hay comando de cobro a cliente. |
| `GET /rcv/conciliacion` | `documentos:ver` | `periodo` opcional (valida la forma `AAAA-MM`, no el mes calendario); omisión: mes actual chileno → `{periodo,resumen,registros}` de estados guardados. No es la comparación calculada. |
| `GET /products`, `POST /products` | Cuenta vigente | Sin payload útil: ambas responden `403` sin leer ni escribir el catálogo global. |
| `GET /products/:id`, `PUT /products/:id`, `DELETE /products/:id` | Cuenta vigente | Cualquier ID: `403`, sin buscarlo. En estas cinco operaciones, un token de plataforma no sustituye al JWT (`401`). |

**Al adaptar un cliente anterior:** use `/productos` con permisos empresariales, no `/products`; confirme ventas inmediatas sin cliente ni crédito; no marque los IDs textuales de alertas; no use `/conteos/actual` para ajustar; no deduzca permisos actuales del login. El registro público no permite altas. El contrato conserva lecturas, no reactiva cotizaciones, cuentas por cobrar, asociación automática DTE–compra ni alertas fiscales.

Puntos de montaje: [aplicación](../src/app.js) (OAuth e importaciones), [composición bajo `/api`](../src/routes/index.js), [catálogo denegado](../src/modules/products/products.routes.js). Para relacionar los tramos con RF y criterios, consulte la [trazabilidad C2](validacion-integral-v2-trazabilidad.md) y la [actualización C2.1](trazabilidad-c2-1.md).
