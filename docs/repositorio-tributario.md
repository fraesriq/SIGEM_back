# Consultar un documento tributario

Usa el `id` del listado para consultar las líneas del documento o descargar su XML. El `folio` es el número tributario, no el identificador de la ruta. Todas las consultas requieren sesión y permiso efectivo `documentos:ver`; solo muestran datos de la empresa de la sesión.

| Solicitud | Respuesta |
|---|---|
| `GET /api/documentos` | Lista ordenada por fecha e identificador descendentes. Cada fila contiene `id`, `tipo`, `folio`, `contraparte`, `fecha`, `total` y `estado`. El folio es numérico si es un entero seguro en JavaScript; en otro caso es una cadena exacta. |
| `GET /api/documentos/:id` | Objeto `data` con `id`, `tipo` (código numérico), `folio` (siempre cadena), `origen`, `rutEmisor`, `rutReceptor`, `fecha`, `neto`, `exento`, `iva`, `total` y `detalles`. |
| `GET /api/documentos/:id/xml` | XML guardado como adjunto `DTE_<tipo>_<folio>.xml`. Si no hay XML, devuelve `404`: `El documento no tiene XML guardado`. |
| `GET /api/rcv/conciliacion?periodo=AAAA-MM` | Devuelve `periodo`, `resumen` y `registros`. Si se omite el período, usa el mes actual en Chile. La diferencia de montos solo se muestra cuando el documento asociado pertenece a la misma empresa. |

En el detalle, los importes son cadenas decimales. `detalles` está ordenado por `linea`; cada línea contiene `linea`, `descripcion`, `cantidad`, `precio` y `monto`. Los tres últimos valores también son cadenas decimales.

En compras, el listado muestra el proveedor asociado de la misma empresa o, si no existe esa asociación, el RUT emisor. En ventas muestra el cliente asociado de la empresa o `Consumidor final`. Estas lecturas no generan vínculos comerciales.

Sin sesión, las rutas devuelven `401`; sin permiso, `403`. Consultar el detalle o XML de un documento inexistente o de otra empresa devuelve el mismo `404`: `Documento no encontrado`.
