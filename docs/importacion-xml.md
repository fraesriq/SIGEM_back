# Importar una factura externa

En **Documentos tributarios y RCV → Importar**, selecciona la factura individual tipo 33 en UTF-8. Se necesita `documentos:crear`. La empresa y el actor se toman de la sesión, no del archivo ni del formulario. El RUT de la empresa debe aparecer exactamente en uno de los dos roles: receptor en una compra, emisor en una venta. El período se obtiene de la fecha de emisión.

**Esta operación registra documentación, no mercadería ni cobros.** No crea compras, ventas, cuentas, lotes o movimientos de inventario, ni vincula una factura a una compra. Tampoco emite o firma documentos ni consulta al SII. Los importes son los informados en el XML: no se recalculan con reglas del POS.

## Resultado de la carga

`POST /api/importaciones` admite `multipart/form-data` con un único `file` (máximo 1 MiB) y `tipo=XML_DTE`. Para XML se debe omitir `periodo`: si se envía, la API devuelve 400 antes de registrar el archivo, aunque coincida con la fecha de emisión. Se puede reintentar sin ese campo. Otros formatos de carga no están habilitados.

| Estado | Significado |
|---|---|
| `IMPORTADO` (201) | Se guardaron cabecera, detalles y texto UTF-8 original; la descarga conserva los bytes, incluido BOM si existe. |
| `DUPLICADO` (200) | La factura ya existe con los mismos bytes; no se creó otra copia. |
| `RECHAZADO` (200) | Se procesó el archivo y se registró el error; no se incorporó ni sustituyó un documento. Consulta `errores[].codigo` y `mensaje`. |

El resumen contiene `archivo`, `estado`, `total`, `ok`, `error`, `errores`, `importacionId` y `documentoId` (nulo sin documento). La unidad de carga es una factura: un duplicado tiene `total=1`, `ok=0`, `error=0`. Los errores de archivo no tienen número de línea. Un formulario inválido, un cuerpo demasiado grande o un tipo no admitido se rechazan antes de iniciar una importación (400/413/415). Las solicitudes sin sesión o permiso se rechazan con 401/403.

El SHA-256 identifica el archivo dentro de la empresa. La identidad fiscal es empresa, tipo, folio y RUT emisor normalizado. Dos emisores pueden compartir un folio. Una identidad ya registrada con distintos bytes, incluso si solo difiere el formato, se informa como `IDENTIDAD_EN_CONFLICTO`. No se sobrescribe el original. La decisión se toma bajo bloqueo de la empresa. Archivo, errores, documento, detalles y auditoría se confirman o revierten juntos. Un reenvío genera auditoría del intento sin duplicar filas documentales.

Para consultar, buscar y descargar se requiere `documentos:ver`. Véanse el [perfil XML](formato-factura33.md) y el [contrato de lectura](repositorio-tributario.md). El prototipo también ofrece un [perfil CSV provisional para compras y ventas](perfil-rcv-provisional.md). Su compatibilidad con exportaciones reales del SII no está acreditada.
