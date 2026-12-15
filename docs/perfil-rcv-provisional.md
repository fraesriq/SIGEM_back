# CSV provisional de compras y ventas

Use la plantilla del libro que desea importar y seleccione el período de sus documentos. Las plantillas de SIGEM son ejemplos académicos con datos sintéticos: **no son exportaciones oficiales ni acreditan compatibilidad con archivos reales del SII**.

## Preparar el archivo

Conserve la primera fila completa, con el mismo orden, espacios y acentos. El encabezado de compras es:

```csv
Clase Registro;RUT Empresa;Tipo Doc;RUT Proveedor;Folio;Fecha Docto;Razón Social;Monto Neto;Monto Exento;IVA;Monto Total
INDIVIDUAL;1-9;33;3-5;8101;2026-12-10;Contraparte sintética;100.00;6.50;19.00;125.50
```

En ventas, la cuarta columna es `RUT Receptor`; la plantilla usa el folio `9101`. Para ambos ejemplos seleccione `2026-12`.

| Campo | Regla del prototipo |
|---|---|
| Clase Registro | `INDIVIDUAL` identifica un documento; `AGREGADO` se informa como `NO_COMPARABLE`, sin generar documento. |
| RUT Empresa y RUT de la contraparte | Ambos deben ser válidos, con dígito verificador, y distintos después de normalizar. En compras la contraparte es el proveedor; en ventas, el receptor. |
| Tipo Doc y Folio | Tipo `33`; folio entero de `1` a `18446744073709551615`, sin ceros iniciales. No convertirlo a número de punto flotante. |
| Fecha Docto | Fecha existente `AAAA-MM-DD`, dentro del período seleccionado `AAAA-MM`. |
| Razón Social | Puede quedar vacía; hasta 150 caracteres. |
| Los cuatro importes | Obligatorios, no negativos, hasta 12 dígitos enteros y dos decimales con punto. Sin separador de miles ni notación científica. Se conservan a dos decimales, sin recalcular impuestos ni total. |

Guarde en UTF-8 con o sin BOM. Separe los campos con `;`. Si el nombre contiene punto y coma o un salto de línea, enciérrelo entre comillas dobles; duplique una comilla literal: `"Café; ""Sur"""` representa `Café; "Sur"`.

## Interpretar un rechazo

- **Archivo completo:** codificación inválida, encabezado distinto, archivo sin registros, sintaxis rota (por ejemplo, comillas sin cerrar) o límite superado. No se devuelve una lectura parcial.
- **Solo un registro:** clase, número de columnas o datos inválidos. El diagnóstico identifica el registro lógico, sin reproducir los datos enviados. El encabezado es el registro 1: un salto de línea dentro de un nombre entre comillas no cambia la numeración. El total cuenta tanto registros válidos como registros con error.
- **Límites académicos:** 1 MiB, 2.000 registros de datos, 64 campos por registro como protección del lector (el perfil exige exactamente 11), 1.024 unidades UTF-16 por campo y límite de lectura `max_record_size` de 4.096. La longitud permitida de una razón social válida sigue siendo 150 caracteres.

## Carga y resultados en SIGEM

En **Documentos tributarios y RCV → Importar**, elija compras o ventas, descargue la plantilla correspondiente y seleccione el mes. Para ver el resultado de la comparación, abra **Conciliación RCV** y seleccione ese mismo mes. [Cómo interpretar cada estado](conciliacion-provisional.md).

La API requiere sesión y permiso `documentos:crear`. `GET /api/rcv/plantillas/COMPRA` y `GET /api/rcv/plantillas/VENTA` descargan los ejemplos. `POST /api/importaciones/rcv` recibe `multipart/form-data` con un único `file`, `tipo=RCV_COMPRAS` o `RCV_VENTAS` y `periodo=AAAA-MM`. El RUT de empresa de cada registro, incluidos los agregados, debe coincidir con la empresa de la sesión.

- Si hay filas nuevas, devuelve **201**: `IMPORTADO` o `PARCIAL`. Los errores de datos de una fila no descartan las filas válidas. Si no hay filas nuevas, devuelve **200**: `DUPLICADO` si hay filas repetidas o `RECHAZADO` si no se pudo aceptar ninguna. Consulte siempre `errores`; `noComparables` está incluido en `error`.
- Un archivo ilegible se rechaza completo y queda registrado como un intento con error; no se estima cuántos documentos contenía. Las solicitudes sin autorización, con un período inválido o que exceden el límite de transporte se rechazan antes de registrar una importación.
- La misma carga en la misma empresa, libro y mes no duplica filas ni errores. Elegir otro período permite corregir un intento rechazado, sin borrar su historial. En archivos distintos se compara la identidad fiscal y se conservan los datos originales si se detecta un conflicto. En compras, proveedores distintos pueden usar el mismo folio. En ventas, cambiar el receptor de un folio del mismo emisor no crea otra factura.
- Cada intento procesado deja una auditoría con actor, fecha, nombre de archivo, conteos y SHA-256 de sus bytes. La clave de idempotencia del archivo también incorpora libro y período. Si no se puede escribir la auditoría, se revierte la transacción. No se crean movimientos de inventario ni operaciones comerciales.

## Evidencia pública y límites de compatibilidad

| Referencia | Qué respalda |
|---|---|
| [Ivexa: cuadrar documentos recibidos](https://ivexa.cl/docs/referencia/cuadrar-recibidos/) | Describe el detalle de **compras** separado por punto y coma y menciona literalmente `Tipo Doc`, `RUT Proveedor`, `Folio`, `Fecha Docto` y `Monto Total`. No valida el encabezado completo de SIGEM ni el de ventas. |
| [ArchivoDTE: libro de compras](https://archivodte.cl/blog/libro-de-compras-sii-rcv) | Describe conceptos del registro mensual: identificación y nombre de la contraparte, neto, exento, IVA y total. Respalda su significado, no estos nombres de columna ni su orden. |
| [SII: preguntas frecuentes del RCV](https://www.sii.cl/preguntas_frecuentes/factura_electronica/001_003_7006.htm) (actualización: 22-05-2025) | Distingue «Descargar Detalles» de «Resúmenes». No especifica los encabezados literales ni la codificación del archivo. |

La clase explícita, el RUT de empresa, el encabezado de ventas, el orden fijo, la codificación, los formatos de fecha y números, los límites y el tratamiento de errores son **convenciones provisionales de SIGEM**. La prueba local `node --test tests/t5-perfil-rcv.test.js` comprueba el lector con datos sintéticos; la compatibilidad directa con exportaciones reales de cada libro queda pendiente de muestras representativas.
