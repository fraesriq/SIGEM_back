# Consultar ventas, compras e inventario

Usa `GET /api/reportes/{nombre}` para consultar las columnas y filas en JSON. Agrega `formato=csv` para descargar la misma selección. Cada solicitud requiere `reportes:ver` y el permiso de lectura del dominio correspondiente; la empresa se obtiene de la sesión, no de los filtros.

| Nombre | Filtros | Qué representa cada fila |
|---|---|---|
| `ventas` | `desde` y `hasta` | Venta al contado confirmada. El folio y el total comercial provienen de la venta. Un cobro `REGISTRADO` muestra el ajuste y el importe acreditados. Un cobro `HISTORICO` sin evidencia conserva esos dos campos nulos en JSON y vacíos en CSV. |
| `compras` | `desde` y `hasta` | Compra directa identificada por su referencia `OC-`. La condición original proviene de la confirmación; el estado y el saldo son los actuales, aunque la compra sea anterior. Una compra gratuita conserva su importe cero. |
| `inventario` | Sin fechas | Producto activo con su unidad y la suma del stock de las bodegas propias. Sin existencias, el stock es cero. Solo es bajo cuando es estrictamente menor que el mínimo. |

Las fechas usan `YYYY-MM-DD` y ambos extremos están incluidos. Cada fecha omitida toma el día actual de `America/Santiago`. No se admiten fechas inexistentes, períodos invertidos ni filtros de fecha para inventario.

Ejemplo: `GET /api/reportes/ventas?desde=2024-02-01&hasta=2024-02-29&formato=csv`. Para importar el archivo, selecciona UTF-8 con BOM, separador `;` y punto decimal. Incluso sin movimientos, el CSV conserva los encabezados. Consultar o descargar no modifica compras, ventas, pagos ni existencias.

Las celdas con comillas, separadores o saltos de línea se entrecomillan; una comilla interna se duplica. En texto que una hoja de cálculo podría interpretar como fórmula se antepone un apóstrofo. Los ajustes numéricos negativos conservan su signo. Para preservar folios largos, importa esa columna como **texto**. Cada descarga registra empresa, actor, reporte, filtros y número de filas; no se guarda el contenido del archivo en la bitácora.
