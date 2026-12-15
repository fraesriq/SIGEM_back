# Comparar facturas con el RCV del mes

`GET /api/rcv/comparacion?periodo=2040-02` compara las facturas electrónicas tipo 33 de la empresa autenticada con sus filas individuales del RCV. Requiere el permiso `documentos:ver`. Sin `periodo` se usa el mes actual en Chile. Un valor explícito debe identificar un mes válido entre `1000-01` y `9999-12`; de lo contrario, la respuesta es HTTP 400.

## Interpretar el resultado

La respuesta incluye `periodo`, `resumen` y `registros` dentro de `data`. Los folios y los montos se entregan como texto. La comparación usa el total almacenado, incluidos los centavos, sin redondearlo como una venta del POS.

| Estado | Significado |
|---|---|
| `COINCIDE` | Hay un documento y una fila RCV con la misma identidad y total. |
| `DIFERENCIA_MONTO` | La identidad coincide, pero el total es distinto. |
| `SIN_XML` | Solo consta la fila RCV. |
| `SIN_RCV` | Solo consta el documento del repositorio. |
| `NO_COMPARABLE` | Varias filas representan la misma identidad normalizada. No se elige un monto entre duplicados. |

La identidad incluye empresa, libro, tipo, folio y RUT normalizado de la contraparte. En compras, la empresa debe ser la receptora; en ventas, la emisora. Para el documento cuenta la fecha de emisión; para el RCV, su período y fecha de documento. Un agregado registrado como `NO_COMPARABLE` en una importación RCV del mes solo incrementa `resumen.noComparables`: no se inventa un folio. Una fila cuya identidad fiscal no se puede establecer tampoco se empareja.

## Diferencia con la conciliación histórica

`v_conciliacion_rcv` resume estados ya almacenados; no descubre documentos sin fila RCV ni recalcula coincidencias por identidad. `GET /api/rcv/conciliacion` conserva su contrato histórico. La comparación nueva lee ambos conjuntos en una sola consulta y no actualiza la vista, los vínculos, los estados ni los documentos originales. El resultado corresponde al perfil académico provisional: no acredita compatibilidad con exportaciones reales del SII.
