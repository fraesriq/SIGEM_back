# Qué factura XML admite el prototipo

El lector admite **un DTE individual de tipo 33**, en UTF-8, basado en el ejemplo
`xmlFor` de `database/seeds/generar_seed.js`. Es un perfil sintético local: no
acredita compatibilidad general con archivos reales del SII. No emite, firma,
verifica firmas ni consulta servicios externos.

## Cómo preparar el archivo

La raíz `DTE` contiene un único `Documento`, con un `Encabezado` y entre 1 y
500 elementos `Detalle`. Los nombres distinguen mayúsculas de minúsculas.
Cada campo debe aparecer una sola vez dentro de su sección.

| Sección | Campos obligatorios | Opcionales |
|---|---|---|
| Encabezado/IdDoc | `TipoDTE` (33), `Folio`, `FchEmis` | — |
| Encabezado/Emisor | `RUTEmisor` | `RznSoc` |
| Encabezado/Receptor | `RUTRecep` | `RznSocRecep` |
| Encabezado/Totales | `MntNeto`, `IVA`, `MntTotal` | `MntExe` (cero si no se informa), `TasaIVA` |
| Detalle | `NroLinDet`, `NmbItem`, `QtyItem`, `PrcItem`, `MontoItem` | — |

- El folio es un entero positivo sin ceros iniciales, hasta 18446744073709551615.
  Los dos RUT deben tener dígito verificador válido. La fecha es una fecha
  existente en formato `AAAA-MM-DD`, con año entre 1000 y 9999.
- Los importes admiten hasta 12 cifras enteras y dos decimales; la cantidad
  debe ser positiva y admite hasta nueve cifras enteras y tres decimales.
  Use punto decimal, sin signos, separadores de miles ni exponentes. El lector
  no recalcula el total ni redondea el precio, la cantidad o los importes.
- Cada número de línea es único y está entre 1 y 65535. La descripción admite
  entre 1 y 200 caracteres. Razones sociales y tasa son informativas: se
  conservan en el original, no se usan para calcular ni sustituir campos.

## Límites y conservación

Se admite XML 1.0 sin espacio de nombres, o con todos los elementos en
`http://www.sii.cl/SiiDte`, por defecto o mediante prefijo. Son opcionales el
atributo `version="1.0"` de `DTE` y el atributo `ID` de `Documento` (hasta
128 unidades UTF-16). No se admiten secciones o atributos adicionales.

El máximo es 1 MiB por archivo, cinco niveles de elementos, 4096 elementos y
4096 unidades UTF-16 de texto por campo. No se admiten DTD, declaraciones de
entidades ni instrucciones de procesamiento; la declaración XML inicial es
opcional. El espacio de nombres es un identificador literal, no una dirección
que el lector consulte.

Se conserva el original UTF-8 completo, incluidos el BOM, si existe, y los
saltos de línea. Un rechazo informa un código y un motivo fijo, sin copiar
contenido del documento.
