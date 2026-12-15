# Consultar y mantener proveedores

El catálogo usa la empresa de la sesión autenticada. Editar un proveedor conserva su `id` y sus relaciones de compra.

| Método y ruta | Permiso | Respuesta en `data` |
|---|---|---|
| `GET /api/proveedores` | `compras:ver` | 200: lista con `id` y los seis campos siguientes |
| `POST /api/proveedores` | `compras:crear` | 201: `{"id":13}` |
| `PATCH /api/proveedores/:id` | `compras:editar` | 200: `{"ok":true}` |

Para registrar, envíe `{"rut":"12.345.670-K","razonSocial":"Suministros"}`. El RUT se valida por módulo 11 y se guarda como `12345670-K`. La razón social admite hasta 150 caracteres. Los campos opcionales son `contactoNombre` (100), `email` (120, correo válido), `telefono` (30) y `direccion` (200).

Para editar, envíe solo los campos que desea cambiar. Un contacto omitido se conserva; `null` o una cadena en blanco lo borra. No se admite eliminar proveedores ni enviar `empresaId`, `activo` o `diasPago`.

Los datos inválidos devuelven 400; un RUT duplicado en la empresa, 409. Un identificador de otra empresa no se distingue de uno inexistente (404). Sin sesión se devuelve 401 y sin el permiso requerido, 403. Cada escritura y su evento de auditoría se confirman en la misma transacción.
