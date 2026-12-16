# Consultar y descargar el detalle tributario de un mes

Use `GET /api/exportacion-contable?periodo=2040-02` para consultar el detalle y añada `&formato=csv` para descargar `tributario-2040-02.csv`. Es una exportación provisional de facturas individuales tipo 33, no un archivo oficial del SII. Requiere una sesión activa con ambos permisos vigentes: `documentos:ver` y `reportes:crear`.

La vista previa entrega `data.columnas` y `data.filas` en el mismo orden que el CSV (UTF-8 con BOM, separado por `;`). Si no hay registros, se conservan los encabezados. El período `AAAA-MM` es obligatorio. Solo se leen documentos de la empresa autenticada con fecha en el mes; el RCV también debe pertenecer al período solicitado. La descarga registra el evento en la bitácora sin guardar el contenido del archivo.

## Cómo interpretar una fila

En cada libro la factura se identifica por empresa, tipo, folio y RUT emisor normalizado. Dos proveedores distintos pueden usar el mismo folio de compra. En ventas, el emisor es la propia empresa: un cambio de receptor no crea otra factura. Las fechas y los identificadores de documento XML y registro RCV permiten rastrear ambas fuentes. Los folios, identificadores e importes se entregan como texto: impórtelos sin conversión automática en la hoja de cálculo.

| Estado | Dónde leer los importes |
|---|---|
| `COINCIDE` | Neto, exento, IVA y total aparecen una sola vez: los cuatro coinciden. |
| `SIN_XML` / `SIN_RCV` | Las mismas columnas muestran el único registro disponible. |
| `DIFERENCIA_MONTO` | Las columnas con sufijo `XML` o `RCV` muestran cada desglose original. El importe común queda vacío, incluso si coinciden los totales. |
| `CONFLICTO_RECEPTOR` | Una sola venta con receptores distintos. La observación identifica el receptor de cada fuente; se conservan ambos IDs e importes por separado, sin contraparte ni total común. |
| `NO_COMPARABLE` | Si hay duplicados, la observación detalla los importes por fuente e ID sin seleccionar un documento ganador. Si falta una identidad fiscal válida o hay agregados sin detalle individual, se informa el recuento sin asignarle folio ni importes. |

No sume las columnas de ambas fuentes. El informe no modifica documentos ni conciliaciones. La [comparación provisional](conciliacion-provisional.md) conserva su criterio anterior de comparación por total.
